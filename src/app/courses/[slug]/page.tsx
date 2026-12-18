import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function CoursePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, description")
    .eq("slug", slug)
    .single();

  if (!course) notFound();

  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, section_title, order_index, title, type")
    .eq("course_id", course.id)
    .order("order_index", { ascending: true });

  const lessonList = lessons ?? [];
  const lessonIds = lessonList.map((l) => l.id);
  const { data: progressRows } = lessonIds.length
    ? await supabase
        .from("progress")
        .select("lesson_id, status, score, max_score")
        .in("lesson_id", lessonIds)
    : { data: [] };

  const progressMap = new Map((progressRows ?? []).map((p) => [p.lesson_id, p]));
  const completedCount = (progressRows ?? []).filter((p) => p.status === "completed").length;
  const pct = lessonList.length > 0 ? Math.round((completedCount / lessonList.length) * 100) : 0;

  // Group lessons by section_title preserving order
  const sections: { title: string; items: typeof lessonList }[] = [];
  for (const lesson of lessonList) {
    const last = sections[sections.length - 1];
    if (last && last.title === lesson.section_title) {
      last.items.push(lesson);
    } else {
      sections.push({ title: lesson.section_title, items: [lesson] });
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/" className="text-xs text-zinc-500 hover:underline">
          ← All courses
        </Link>
        <h1 className="text-2xl font-semibold text-zinc-900">{course.title}</h1>
        {course.description && <p className="text-sm text-zinc-600">{course.description}</p>}

        <div className="pt-2">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              {completedCount} of {lessonList.length} lessons completed
            </span>
            <span>{pct}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
            <div className="h-full bg-zinc-900 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map((section) => (
          <div
            key={section.title}
            className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
          >
            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-600">
              {section.title}
            </div>
            <div className="divide-y divide-zinc-100">
              {section.items.map((lesson) => {
                const p = progressMap.get(lesson.id);
                return (
                  <Link
                    key={lesson.id}
                    href={`/courses/${course.slug}/${lesson.id}`}
                    className="flex items-center justify-between px-4 py-3 hover:bg-zinc-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900">{lesson.title}</p>
                      <p className="text-xs capitalize text-zinc-500">{lesson.type}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        p?.status === "completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : p
                            ? "bg-amber-50 text-amber-700"
                            : "text-zinc-400"
                      }`}
                    >
                      {p
                        ? `${p.status}${p.score !== null ? ` (${p.score}${p.max_score ? `/${p.max_score}` : ""})` : ""}`
                        : "Not started"}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        {sections.length === 0 && (
          <p className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
            No lessons published in this course yet.
          </p>
        )}
      </div>
    </div>
  );
}
