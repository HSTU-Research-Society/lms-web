import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import { DashboardCatalog, type DashboardCourseItem } from "@/components/DashboardCatalog";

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
  prerequisite_course_id?: number | null;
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

  const [{ data: courses }, { data: progressRows }, { data: certRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("*, lessons(id, order_index)")
      .order("created_at", { ascending: false }),
    supabase
      .from("progress")
      .select("lesson_id, status")
      .eq("user_id", user.id)
      .eq("status", "completed"),
    supabase.from("certificates").select("course_id").eq("user_id", user.id)
  ]);

  const courseList = (courses as unknown as DashboardCourse[]) ?? [];
  const completedSet = new Set((progressRows ?? []).map((p) => p.lesson_id));
  const certCourseSet = new Set((certRows ?? []).map((c) => c.course_id));
  const courseById = new Map(courseList.map((c) => [c.id, c]));

  const isCourseCompleted = (c: DashboardCourse) => {
    if (certCourseSet.has(c.id)) return true;
    const ls = c.lessons ?? [];
    return ls.length > 0 && ls.every((l) => completedSet.has(l.id));
  };

  const catalogItems: DashboardCourseItem[] = courseList.map((course) => {
    const rawLessons = (course.lessons ?? []).slice();
    rawLessons.sort((a, b) => a.order_index - b.order_index);

    const total = rawLessons.length;
    const completed = rawLessons.filter((l) => completedSet.has(l.id)).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const nextLesson = rawLessons.find((l) => !completedSet.has(l.id)) ?? rawLessons[0];

    let prerequisiteTitle: string | null = null;
    if (course.prerequisite_course_id && !certCourseSet.has(course.prerequisite_course_id)) {
      const prereq = courseById.get(course.prerequisite_course_id);
      if (prereq && !isCourseCompleted(prereq)) {
        prerequisiteTitle = prereq.title;
      }
    }

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      image_url: course.image_url ?? null,
      instructor: course.instructor ?? null,
      duration: course.duration ?? null,
      level: course.level ?? null,
      category: course.category ?? null,
      totalLessons: total,
      completedLessons: completed,
      pct,
      nextLessonId: nextLesson?.id ?? null,
      prerequisiteTitle
    };
  });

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

        {catalogItems.length === 0 ? (
          <div className="mt-8 rounded-lg border border-slate-200 bg-white p-8 text-sm text-muted">
            You aren&apos;t enrolled in any cohorts yet (
            <span className="font-mono text-xs text-ink">{user.email}</span>). Contact your HSTU
            Research Society coordinator to receive an invitation.
          </div>
        ) : (
          <DashboardCatalog courses={catalogItems} />
        )}
      </div>
    </div>
  );
}
