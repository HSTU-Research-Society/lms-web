import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LessonPlayer } from "@/components/LessonPlayer";
import type { Lesson, ProgressRow } from "@/types/lms";

export default async function LessonPage({
  params
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const numericId = Number(lessonId);
  if (Number.isNaN(numericId)) notFound();

  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title")
    .eq("slug", slug)
    .single();

  if (!course) notFound();

  const { data: allLessons } = await supabase
    .from("lessons")
    .select("*")
    .eq("course_id", course.id)
    .order("order_index", { ascending: true });

  const lessons = (allLessons as Lesson[]) ?? [];
  const idx = lessons.findIndex((l) => l.id === numericId);
  if (idx === -1) notFound();

  const lesson = lessons[idx];
  const prevLessonId = lessons[idx - 1]?.id ?? null;
  const nextLessonId = lessons[idx + 1]?.id ?? null;

  const { data: progressRows } = await supabase
    .from("progress")
    .select("*")
    .in(
      "lesson_id",
      lessons.map((l) => l.id)
    );

  const progressMap = new Map(
    ((progressRows as ProgressRow[]) ?? []).map((p) => [p.lesson_id, p])
  );

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      {/* Compact Course Sidebar */}
      <aside className="space-y-3">
        <Link
          href={`/courses/${course.slug}`}
          className="block text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:underline"
        >
          ← {course.title}
        </Link>
        <div className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {lessons.map((item) => {
            const active = item.id === lesson.id;
            const p = progressMap.get(item.id);
            return (
              <Link
                key={item.id}
                href={`/courses/${course.slug}/${item.id}`}
                className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                  active
                    ? "bg-zinc-900 font-medium text-white"
                    : "text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                <span className="truncate">{item.title}</span>
                {p?.status === "completed" && (
                  <span className={active ? "text-emerald-300" : "text-emerald-600"}>✓</span>
                )}
              </Link>
            );
          })}
        </div>
      </aside>

      {/* Main Lesson Player */}
      <div>
        <LessonPlayer
          courseSlug={course.slug}
          lesson={lesson}
          initialProgress={progressMap.get(lesson.id) ?? null}
          prevLessonId={prevLessonId}
          nextLessonId={nextLessonId}
        />
      </div>
    </div>
  );
}
