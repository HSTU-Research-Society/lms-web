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

  // Single parallel round-trip: course + nested lessons, and user's progress
  const [{ data: course }, { data: progressRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, slug, title, description, lessons(id, section_title, order_index, title, type)")
      .eq("slug", slug)
      .single(),
    supabase.from("progress").select("lesson_id, status, score, max_score")
  ]);

  if (!course) notFound();

  const lessonList = (
    (course.lessons as unknown as {
      id: number;
      section_title: string;
      order_index: number;
      title: string;
      type: string;
    }[]) ?? []
  ).slice();
  lessonList.sort((a, b) => a.order_index - b.order_index);

  const lessonIdSet = new Set(lessonList.map((l) => l.id));
  const courseProgress = (progressRows ?? []).filter((p) => lessonIdSet.has(p.lesson_id));
  const progressMap = new Map(courseProgress.map((p) => [p.lesson_id, p]));
  const completedCount = courseProgress.filter((p) => p.status === "completed").length;
  const pct = lessonList.length > 0 ? Math.round((completedCount / lessonList.length) * 100) : 0;

  const nextLesson =
    lessonList.find((l) => progressMap.get(l.id)?.status !== "completed") ?? lessonList[0];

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
    <div className="min-h-[80vh] bg-canvas">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-12">
          <Link
            href="/dashboard"
            className="font-mono text-xs uppercase tracking-wider text-cobalt hover:underline"
          >
            ← My Learning
          </Link>
          <h1 className="phi-h2 mt-3 font-semibold text-ink">{course.title}</h1>
          {course.description && (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">
              {course.description}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-6">
            {nextLesson && (
              <Link
                href={`/courses/${course.slug}/${nextLesson.id}`}
                className="rounded-md bg-cobalt px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover"
              >
                {completedCount > 0 ? "Continue Learning" : "Start Course"}
              </Link>
            )}
            <div className="flex items-center gap-3">
              <div className="h-1.5 w-36 overflow-hidden rounded-full bg-slate-surface">
                <div className="h-full bg-cobalt transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="font-mono text-xs text-muted">
                {completedCount} / {lessonList.length} COMPLETED
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        {sections.map((section) => {
          const secCompleted = section.items.filter(
            (item) => progressMap.get(item.id)?.status === "completed"
          ).length;

          return (
            <div
              key={section.title}
              className="overflow-hidden rounded-lg border border-slate-200 bg-white"
            >
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-surface px-5 py-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink">
                  {section.title}
                </span>
                <span className="font-mono text-xs text-emerald-700">
                  {secCompleted} / {section.items.length}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {section.items.map((lesson) => {
                  const p = progressMap.get(lesson.id);
                  return (
                    <Link
                      key={lesson.id}
                      href={`/courses/${course.slug}/${lesson.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-surface/50"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink">{lesson.title}</p>
                        <p className="text-xs capitalize text-muted">{lesson.type}</p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs ${
                          p?.status === "completed"
                            ? "font-semibold text-emerald-700"
                            : p
                              ? "font-medium text-amber-700"
                              : "text-slate-400"
                        }`}
                      >
                        {p?.status === "completed"
                          ? p.score !== null
                            ? `${p.score}${p.max_score ? ` / ${p.max_score}` : ""}`
                            : "✓ Completed"
                          : p
                            ? p.status
                            : "Not started"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}

        {sections.length === 0 && (
          <p className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-muted">
            No lessons published in this cohort yet.
          </p>
        )}
      </div>
    </div>
  );
}
