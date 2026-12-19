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
    <div className="min-h-[82vh] bg-white">
      <div className="mx-auto grid max-w-6xl lg:grid-cols-[270px_1fr]">
        {/* Course Syllabus Sidebar */}
        <aside className="border-b border-slate-200 bg-canvas lg:min-h-[82vh] lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-200 px-5 py-4">
            <Link
              href={`/courses/${course.slug}`}
              className="font-mono text-[11px] uppercase tracking-wider text-cobalt hover:underline"
            >
              ← Syllabus
            </Link>
            <p className="mt-1 truncate text-sm font-semibold text-ink">{course.title}</p>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {lessons.map((item) => {
              const active = item.id === lesson.id;
              const p = progressMap.get(item.id);
              return (
                <Link
                  key={item.id}
                  href={`/courses/${course.slug}/${item.id}`}
                  className={`flex items-center justify-between gap-2 px-5 py-3 transition ${
                    active
                      ? "border-l-2 border-cobalt bg-white pl-[18px] font-semibold text-cobalt"
                      : "text-muted hover:bg-slate-surface/60 hover:text-ink"
                  }`}
                >
                  <span className="truncate">{item.title}</span>
                  {p?.status === "completed" && (
                    <span className="shrink-0 font-mono text-xs text-emerald-600">✓</span>
                  )}
                </Link>
              );
            })}
          </div>
        </aside>

        {/* Distraction-Free Lesson Workspace */}
        <div className="px-6 py-10 sm:px-14">
          <div className="mx-auto max-w-3xl">
            <LessonPlayer
              courseSlug={course.slug}
              lesson={lesson}
              initialProgress={progressMap.get(lesson.id) ?? null}
              prevLessonId={prevLessonId}
              nextLessonId={nextLessonId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
