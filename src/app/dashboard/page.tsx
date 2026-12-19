import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="min-h-[75vh] bg-canvas px-6 py-24">
        <div className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cobalt">
            Invite-Only Portal
          </p>
          <h1 className="phi-h3 mt-3 font-semibold text-ink">Sign in to access your cohorts</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Use your invited Google account to enter your active HSTU Research Society courses.
          </p>
          <div className="mt-7">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="dashboard_gate"
              className="rounded-md bg-cobalt px-6 py-3 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-60"
            />
          </div>
        </div>
      </div>
    );
  }

  // RLS automatically restricts this query to courses the student is invited to.
  const { data: courses } = await supabase
    .from("courses")
    .select("id, slug, title, description")
    .order("created_at", { ascending: false });

  const courseList = courses ?? [];
  const courseIds = courseList.map((c) => c.id);

  const { data: lessons } = courseIds.length
    ? await supabase
        .from("lessons")
        .select("id, course_id, order_index")
        .in("course_id", courseIds)
        .order("order_index", { ascending: true })
    : { data: [] };

  const lessonList = lessons ?? [];
  const lessonIds = lessonList.map((l) => l.id);

  const { data: progressRows } = lessonIds.length
    ? await supabase
        .from("progress")
        .select("lesson_id, status")
        .in("lesson_id", lessonIds)
    : { data: [] };

  const completedSet = new Set(
    (progressRows ?? []).filter((p) => p.status === "completed").map((p) => p.lesson_id)
  );

  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-5xl px-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-cobalt">My Learning</p>
            <h1 className="phi-h2 mt-2 font-semibold text-ink">Active Cohorts</h1>
          </div>
          <Link href="/profile" className="text-sm font-semibold text-cobalt hover:underline">
            View Grades &amp; Progress →
          </Link>
        </div>

        {courseList.length === 0 ? (
          <div className="mt-8 rounded-lg border border-slate-200 bg-white p-8 text-sm text-muted">
            You aren&apos;t enrolled in any cohorts yet (
            <span className="font-mono text-xs text-ink">{user.email}</span>). Contact your HSTU
            Research Society coordinator to receive an invitation.
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {courseList.map((course, idx) => {
              const courseLessons = lessonList.filter((l) => l.course_id === course.id);
              const total = courseLessons.length;
              const completed = courseLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              const nextLesson =
                courseLessons.find((l) => !completedSet.has(l.id)) ?? courseLessons[0];

              return (
                <div
                  key={course.id}
                  className="flex flex-col justify-between gap-6 rounded-lg border border-slate-200 bg-white p-6 transition hover:border-cobalt/40 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                      Cohort {String(idx + 1).padStart(2, "0")} · {total}{" "}
                      {total === 1 ? "Lesson" : "Lessons"}
                    </p>
                    <Link
                      href={`/courses/${course.slug}`}
                      className="mt-1 block text-xl font-semibold text-ink transition hover:text-cobalt"
                    >
                      {course.title}
                    </Link>
                    {course.description && (
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted">{course.description}</p>
                    )}
                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-1.5 w-52 overflow-hidden rounded-full bg-slate-surface">
                        <div
                          className="h-full bg-cobalt transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-muted">{pct}%</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <Link
                      href={
                        nextLesson
                          ? `/courses/${course.slug}/${nextLesson.id}`
                          : `/courses/${course.slug}`
                      }
                      className="rounded-md bg-cobalt px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover"
                    >
                      {completed > 0 ? "Resume" : "Start"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
