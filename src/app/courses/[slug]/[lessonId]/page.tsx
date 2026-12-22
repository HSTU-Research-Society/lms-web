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

  // Single parallel round-trip: course + nested lessons, user's progress, and certificates
  const [{ data: course }, { data: progressRows }, { data: certRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, slug, title, enforce_order, prerequisite_course_id, lessons(*)")
      .eq("slug", slug)
      .single(),
    supabase.from("progress").select("*"),
    supabase.from("certificates").select("course_id")
  ]);

  if (!course) notFound();

  const progressList = (progressRows as ProgressRow[]) ?? [];
  const progressMap = new Map(progressList.map((p) => [p.lesson_id, p]));

  // Check optional prerequisite course gate
  let prerequisiteBlocked: { title: string; slug: string } | null = null;
  if (course.prerequisite_course_id) {
    const hasCert = (certRows ?? []).some((c) => c.course_id === course.prerequisite_course_id);
    if (!hasCert) {
      const { data: prereq } = await supabase
        .from("courses")
        .select("id, slug, title, lessons(id, type)")
        .eq("id", course.prerequisite_course_id)
        .maybeSingle();

      if (prereq) {
        const prereqLessons = ((prereq.lessons as unknown as { id: number; type: string }[]) ?? []).filter(
          (l) => l.type !== "interactive"
        );
        const allPrereqDone =
          prereqLessons.length > 0 &&
          prereqLessons.every((l) => progressMap.get(l.id)?.status === "completed");
        if (!allPrereqDone) {
          prerequisiteBlocked = { title: prereq.title, slug: prereq.slug };
        }
      }
    }
  }

  const lessons = (((course.lessons as unknown as Lesson[]) ?? []).slice()).sort(
    (a, b) => a.order_index - b.order_index
  );
  const idx = lessons.findIndex((l) => l.id === numericId);
  if (idx === -1) notFound();

  // Progressive unlock: each lesson unlocks when its nearest preceding non-interactive lesson
  // is completed (unless require_previous is explicitly false or it's the first lesson).
  const unlockedIds = new Set<number>();
  const blockingLessonById = new Map<number, Lesson | null>();
  for (let i = 0; i < lessons.length; i++) {
    const item = lessons[i];
    const requiresPrev = item.require_previous !== false;
    if (i === 0 || !requiresPrev) {
      unlockedIds.add(item.id);
      blockingLessonById.set(item.id, null);
      continue;
    }

    let prevRequiredIdx = i - 1;
    while (prevRequiredIdx >= 0 && lessons[prevRequiredIdx].type === "interactive") {
      prevRequiredIdx--;
    }

    if (prevRequiredIdx < 0) {
      unlockedIds.add(item.id);
      blockingLessonById.set(item.id, null);
    } else {
      const prevRequired = lessons[prevRequiredIdx];
      blockingLessonById.set(item.id, prevRequired);
      if (progressMap.get(prevRequired.id)?.status === "completed") {
        unlockedIds.add(item.id);
      }
    }
  }

  const rawLesson = lessons[idx];
  const isLocked = Boolean(prerequisiteBlocked) || !unlockedIds.has(rawLesson.id);
  const prevLesson = lessons[idx - 1] ?? null;
  const blockingLesson = blockingLessonById.get(rawLesson.id) ?? prevLesson;
  const nextLesson = lessons[idx + 1] ?? null;
  const nextLessonId = nextLesson?.id ?? null;
  const nextRequiresCurrent = Boolean(
    nextLesson && nextLesson.require_previous !== false && rawLesson.type !== "interactive"
  );

  // Group consecutive lessons by their user-defined module / section_title
  const moduleGroups: { title: string; items: Lesson[] }[] = [];
  for (const item of lessons) {
    const modTitle = item.section_title?.trim() || "Module 1";
    const last = moduleGroups[moduleGroups.length - 1];
    if (last && last.title === modTitle) {
      last.items.push(item);
    } else {
      moduleGroups.push({ title: modTitle, items: [item] });
    }
  }

  const LESSON_TYPE_META: Record<Lesson["type"], { label: string; colorClass: string }> = {
    reading: { label: "Reading", colorClass: "text-emerald-700" },
    video: { label: "Video", colorClass: "text-sky-700" },
    quiz: { label: "Quiz", colorClass: "text-amber-700" },
    assignment: { label: "Assignment", colorClass: "text-rose-700" },
    interactive: { label: "Interactive", colorClass: "text-violet-700" },
    live: { label: "Live Seminar", colorClass: "text-teal-700" }
  };

  // Never send live seminar checkInCode to client props
  const safeLesson: Lesson =
    rawLesson.type === "live"
      ? {
          ...rawLesson,
          content: {
            ...rawLesson.content,
            checkInCode: undefined
          }
        }
      : rawLesson;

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
          <div className="text-sm">
            {moduleGroups.map((group, groupIdx) => (
              <div key={`${group.title}-${groupIdx}`}>
                <div className="border-y border-slate-200/80 bg-slate-surface/75 px-5 py-2 first:border-t-0">
                  <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {group.title}
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const active = item.id === rawLesson.id;
                    const p = progressMap.get(item.id);
                    const itemLocked = Boolean(prerequisiteBlocked) || !unlockedIds.has(item.id);
                    const typeMeta = LESSON_TYPE_META[item.type] ?? {
                      label: item.type,
                      colorClass: "text-slate-500"
                    };

                    if (itemLocked) {
                      return (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-2 px-5 py-3 text-slate-400"
                        >
                          <div className="min-w-0">
                            <p className="truncate">{item.title}</p>
                            <p
                              className={`mt-0.5 font-mono text-[10px] uppercase tracking-wider opacity-60 ${typeMeta.colorClass}`}
                            >
                              {typeMeta.label}
                            </p>
                          </div>
                          <span className="mt-0.5 shrink-0 font-mono text-xs">🔒</span>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={item.id}
                        href={`/courses/${course.slug}/${item.id}`}
                        className={`flex items-start justify-between gap-2 px-5 py-3 transition ${
                          active
                            ? "border-l-2 border-cobalt bg-white pl-[18px] font-semibold text-cobalt"
                            : "text-muted hover:bg-slate-surface/60 hover:text-ink"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate">{item.title}</p>
                          <p
                            className={`mt-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${typeMeta.colorClass}`}
                          >
                            {typeMeta.label}
                          </p>
                        </div>
                        {p?.status === "completed" && (
                          <span className="mt-0.5 shrink-0 font-mono text-xs text-emerald-600">
                            ✓
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Distraction-Free Lesson Workspace */}
        <div className="px-6 py-10 sm:px-14">
          <div className="mx-auto max-w-3xl">
            {prerequisiteBlocked ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-8 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-amber-800">
                  🔒 Prerequisite Required
                </p>
                <h1 className="mt-2 text-xl font-semibold text-amber-950">
                  Complete {prerequisiteBlocked.title} First
                </h1>
                <p className="mt-2 text-sm text-amber-900">
                  This cohort unlocks automatically once you finish its prerequisite course.
                </p>
                <Link
                  href={`/courses/${prerequisiteBlocked.slug}`}
                  className="mt-5 inline-block rounded-md bg-amber-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
                >
                  Open Prerequisite Course →
                </Link>
              </div>
            ) : isLocked ? (
              <div className="rounded-xl border border-slate-200 bg-canvas p-8 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-cobalt">
                  🔒 Progressive Unlock
                </p>
                <h1 className="mt-2 text-xl font-semibold text-ink">Lesson Locked</h1>
                <p className="mt-2 text-sm text-muted">
                  Complete{" "}
                  <strong className="text-ink">
                    {blockingLesson?.title ?? "the previous lesson"}
                  </strong>{" "}
                  to unlock this lesson.
                </p>
                {blockingLesson && (
                  <Link
                    href={`/courses/${course.slug}/${blockingLesson.id}`}
                    className="mt-5 inline-block rounded-md bg-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:bg-cobalt-hover"
                  >
                    Go to Previous Lesson →
                  </Link>
                )}
              </div>
            ) : (
              <LessonPlayer
                courseSlug={course.slug}
                courseTitle={course.title}
                enforceOrder={nextRequiresCurrent}
                lesson={safeLesson}
                initialProgress={progressMap.get(rawLesson.id) ?? null}
                prevLessonId={prevLesson?.id ?? null}
                nextLessonId={nextLessonId}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
