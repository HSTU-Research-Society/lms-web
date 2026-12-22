import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SelfEnrollButton } from "@/components/SelfEnrollButton";

interface CourseWithLessons {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  image_url?: string | null;
  instructor?: string | null;
  duration?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  level?: string | null;
  category?: string | null;
  details?: string | null;
  enforce_order?: boolean;
  open_enrollment?: boolean;
  prerequisite_course_id?: number | null;
  lessons:
    | {
        id: number;
        section_title: string;
        order_index: number;
        title: string;
        type: string;
        require_previous?: boolean;
      }[]
    | null;
}

export default async function CoursePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const [{ data: rawCourse }, { data: progressRows }, { data: certRows }, { data: enrollRows }] =
    await Promise.all([
      supabase
        .from("courses")
        .select("*, lessons(id, section_title, order_index, title, type, require_previous)")
        .eq("slug", slug)
        .single(),
      supabase.from("progress").select("lesson_id, status, score, max_score"),
      supabase.from("certificates").select("course_id"),
      supabase.from("enrollments").select("course_id")
    ]);

  if (!rawCourse) notFound();
  const course = rawCourse as unknown as CourseWithLessons;
  const isEnrolled =
    (enrollRows ?? []).some((e) => e.course_id === course.id) || (course.lessons?.length ?? 0) > 0;

  // Check optional prerequisite course completion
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
        const completedSet = new Set(
          (progressRows ?? []).filter((p) => p.status === "completed").map((p) => p.lesson_id)
        );
        const allPrereqDone =
          prereqLessons.length > 0 && prereqLessons.every((l) => completedSet.has(l.id));
        if (!allPrereqDone) {
          prerequisiteBlocked = { title: prereq.title, slug: prereq.slug };
        }
      }
    }
  }

  const lessonList = (course.lessons ?? []).slice();
  lessonList.sort((a, b) => a.order_index - b.order_index);

  const lessonIdSet = new Set(lessonList.map((l) => l.id));
  const requiredLessons = lessonList.filter((l) => l.type !== "interactive");
  const requiredIdSet = new Set(requiredLessons.map((l) => l.id));
  const courseProgress = (progressRows ?? []).filter((p) => lessonIdSet.has(p.lesson_id));
  const progressMap = new Map(courseProgress.map((p) => [p.lesson_id, p]));
  const completedCount = courseProgress.filter(
    (p) => p.status === "completed" && requiredIdSet.has(p.lesson_id)
  ).length;
  const pct =
    requiredLessons.length > 0 ? Math.round((completedCount / requiredLessons.length) * 100) : 0;

  // Determine which lessons are unlocked progressively (interactive lessons never block)
  const unlockedIds = new Set<number>();
  for (let i = 0; i < lessonList.length; i++) {
    const lesson = lessonList[i];
    const requiresPrev = lesson.require_previous !== false;
    if (i === 0 || !requiresPrev) {
      unlockedIds.add(lesson.id);
    } else {
      let prevRequiredIdx = i - 1;
      while (prevRequiredIdx >= 0 && lessonList[prevRequiredIdx].type === "interactive") {
        prevRequiredIdx--;
      }
      if (
        prevRequiredIdx < 0 ||
        progressMap.get(lessonList[prevRequiredIdx].id)?.status === "completed"
      ) {
        unlockedIds.add(lesson.id);
      }
    }
  }

  const nextLesson =
    lessonList.find(
      (l) => unlockedIds.has(l.id) && progressMap.get(l.id)?.status !== "completed"
    ) ?? lessonList[0];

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
    <div className="min-h-[80vh] bg-canvas py-10">
      <div className="mx-auto max-w-4xl space-y-6 px-6">
        <Link
          href="/dashboard"
          className="inline-block font-mono text-xs uppercase tracking-wider text-cobalt hover:underline"
        >
          ← My Learning
        </Link>

        {/* Google Forms–style Wide Header Image Banner */}
        {course.image_url && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-void shadow-xs">
            <img
              src={course.image_url}
              alt={course.title}
              className="h-48 w-full object-cover sm:h-64"
            />
          </div>
        )}

        {/* Open Enrollment Self-Enroll Banner */}
        {!isEnrolled && course.open_enrollment && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#156936]/30 bg-[#E5F0E8] p-5 text-sm text-[#0F4F28]">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#156936]">
                Open Enrollment Course
              </p>
              <p className="mt-1">
                This course is open to all HSTURS LMS members. Enroll in one click to unlock all
                lessons immediately.
              </p>
            </div>
            <SelfEnrollButton courseId={course.id} courseSlug={course.slug} />
          </div>
        )}

        {/* Prerequisite Gate Banner */}
        {prerequisiteBlocked && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-amber-800">
                🔒 Prerequisite Course Required
              </p>
              <p className="mt-1">
                Complete <strong>{prerequisiteBlocked.title}</strong> to unlock lessons in this
                cohort.
              </p>
            </div>
            <Link
              href={`/courses/${prerequisiteBlocked.slug}`}
              className="rounded-md bg-amber-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
            >
              Go to Prerequisite →
            </Link>
          </div>
        )}

        {/* Google Forms–style Top Info & Metadata Card */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="h-2 w-full bg-cobalt" />
          <div className="p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {course.category && (
                <span className="rounded bg-slate-surface px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-cobalt">
                  {/^foundation(al)?$/i.test(course.category.trim()) ? "Beginner" : course.category}
                </span>
              )}
              {course.level && (
                <span className="rounded border border-slate-200 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted">
                  {/^foundation(al)?$/i.test(course.level.trim()) ? "Beginner" : course.level}
                </span>
              )}
              {course.enforce_order && (
                <span className="rounded border border-cobalt/30 bg-cobalt/5 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-cobalt">
                  Sequential Order
                </span>
              )}
            </div>

            <h1 className="phi-h2 font-semibold text-ink">{course.title}</h1>

            {course.description && (
              <p className="mt-3 text-base leading-relaxed text-muted">{course.description}</p>
            )}

            {/* Structured Course Metadata Grid */}
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-canvas p-4 sm:grid-cols-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Lead Mentor
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {course.instructor || "HSTU Research Society"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Duration</p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {course.duration || "Self-paced"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Level</p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {!course.level || /^foundation(al)?$/i.test(course.level.trim())
                    ? "Beginner"
                    : course.level}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Curriculum
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {lessonList.length} {lessonList.length === 1 ? "Lesson" : "Lessons"}
                </p>
              </div>
            </div>

            {(course.start_date || course.end_date) && (() => {
              const today = new Date().toISOString().slice(0, 10);
              const status =
                course.end_date && today > course.end_date
                  ? "ended"
                  : course.start_date && today < course.start_date
                    ? "upcoming"
                    : "active";
              const fmt = (d: string) => {
                const dt = new Date(`${d}T00:00:00`);
                return Number.isNaN(dt.getTime())
                  ? d
                  : dt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    });
              };
              return (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-canvas px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      Course Timeline
                    </span>
                    <span className="font-medium text-ink">
                      {course.start_date ? fmt(course.start_date) : "Open start"} →{" "}
                      {course.end_date ? fmt(course.end_date) : "Open finish"}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      status === "ended"
                        ? "bg-zinc-200 text-zinc-700"
                        : status === "upcoming"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {status === "ended"
                      ? "Cohort Ended"
                      : status === "upcoming"
                        ? "Upcoming Cohort"
                        : "Active Cohort"}
                  </span>
                </div>
              );
            })()}

            {/* Extended Course Details / Info */}
            {course.details && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-cobalt">
                  Course Details &amp; Overview
                </h2>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-[1.75] text-slate-700">
                  {course.details}
                </p>
              </div>
            )}

            {/* Progress Bar & Primary CTA */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div className="flex items-center gap-3">
                <div className="h-2 w-40 overflow-hidden rounded-full bg-slate-surface">
                  <div className="h-full bg-cobalt transition-all" style={{ width: `${pct}%` }} />
                </div>
                <span className="font-mono text-xs text-muted">
                  {completedCount} / {lessonList.length} COMPLETED ({pct}%)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/courses/${course.slug}/study-guide`}
                  className="rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-slate-surface"
                >
                  Export Study Guide
                </Link>
                {!prerequisiteBlocked && nextLesson && (
                  <Link
                    href={`/courses/${course.slug}/${nextLesson.id}`}
                    className="rounded-md bg-cobalt px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover"
                  >
                    {completedCount > 0 ? "Continue Learning →" : "Start Course →"}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Syllabus Modules */}
        <div className="space-y-5">
          {sections.map((section) => {
            const secCompleted = section.items.filter(
              (item) => progressMap.get(item.id)?.status === "completed"
            ).length;

            return (
              <div
                key={section.title}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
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
                    const locked = Boolean(prerequisiteBlocked) || !unlockedIds.has(lesson.id);
                    const typeLabel = lesson.type === "live" ? "Live Seminar" : lesson.type;

                    if (locked) {
                      return (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between gap-4 bg-slate-50/60 px-5 py-4 opacity-70"
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-500">{lesson.title}</p>
                            <p className="text-xs capitalize text-slate-400">{typeLabel}</p>
                          </div>
                          <span className="shrink-0 font-mono text-xs text-slate-400">
                            🔒 Locked
                          </span>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={lesson.id}
                        href={`/courses/${course.slug}/${lesson.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-surface/50"
                      >
                        <div>
                          <p className="text-sm font-semibold text-ink">{lesson.title}</p>
                          <p className="text-xs capitalize text-muted">{typeLabel}</p>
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
            <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-muted">
              No lessons published in this cohort yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
