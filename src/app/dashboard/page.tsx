import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";

interface DashboardCourse {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  image_url?: string | null;
  instructor?: string | null;
  duration?: string | null;
  level?: string | null;
  category?: string | null;
  lessons: { id: number; order_index: number }[] | null;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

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

  // Single parallel round-trip: courses (with image, metadata & nested lessons) + completed progress
  const [{ data: courses }, { data: progressRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("*, lessons(id, order_index)")
      .order("created_at", { ascending: false }),
    supabase
      .from("progress")
      .select("lesson_id, status")
      .eq("user_id", user.id)
      .eq("status", "completed")
  ]);

  const courseList = (courses as unknown as DashboardCourse[]) ?? [];
  const completedSet = new Set((progressRows ?? []).map((p) => p.lesson_id));

  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-6xl px-6 py-14">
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
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courseList.map((course, idx) => {
              const rawLessons = (course.lessons ?? []).slice();
              rawLessons.sort((a, b) => a.order_index - b.order_index);

              const total = rawLessons.length;
              const completed = rawLessons.filter((l) => completedSet.has(l.id)).length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              const nextLesson =
                rawLessons.find((l) => !completedSet.has(l.id)) ?? rawLessons[0];

              return (
                <article
                  key={course.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-cobalt/50 hover:shadow-sm"
                >
                  {/* Card Header Image */}
                  <Link
                    href={`/courses/${course.slug}`}
                    className="relative block h-44 w-full overflow-hidden bg-void"
                  >
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={course.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-end p-5"
                        style={{
                          background:
                            "linear-gradient(135deg, #070B14 0%, #101829 55%, #0056D2 140%)"
                        }}
                      >
                        <span className="font-mono text-xs uppercase tracking-[0.2em] text-warp-gold/90">
                          COHORT {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                    )}

                    {(course.category || course.level) && (
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        {course.category && (
                          <span className="rounded bg-void/85 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                            {course.category}
                          </span>
                        )}
                        {course.level && (
                          <span className="rounded bg-white/95 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink">
                            {course.level}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-5">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="text-lg font-semibold leading-snug text-ink transition hover:text-cobalt"
                    >
                      {course.title}
                    </Link>

                    {course.description && (
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                        {course.description}
                      </p>
                    )}

                    {/* Metadata Row */}
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
                      {course.instructor && <span>{course.instructor}</span>}
                      {course.instructor && (course.duration || total > 0) && <span>·</span>}
                      {course.duration && <span>{course.duration}</span>}
                      {course.duration && <span>·</span>}
                      <span>
                        {total} {total === 1 ? "Lesson" : "Lessons"}
                      </span>
                    </div>

                    {/* Progress & Actions */}
                    <div className="mt-auto pt-5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[11px] text-muted">
                          {completed} / {total} completed
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-cobalt">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-surface">
                        <div
                          className="h-full bg-cobalt transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="mt-4 flex items-center gap-2.5">
                        <Link
                          href={
                            nextLesson
                              ? `/courses/${course.slug}/${nextLesson.id}`
                              : `/courses/${course.slug}`
                          }
                          className="flex-1 rounded-md bg-cobalt px-4 py-2 text-center text-xs font-semibold text-white transition hover:bg-cobalt-hover"
                        >
                          {completed > 0 ? "Resume" : "Start Cohort"}
                        </Link>
                        <Link
                          href={`/courses/${course.slug}`}
                          className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-slate-surface"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
