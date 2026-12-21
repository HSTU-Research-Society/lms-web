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
  published?: boolean;
  prerequisite_course_id?: number | null;
  lessons: { id: number; order_index: number }[] | null;
}

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const initialQuery = (q ?? "").trim();

  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    return (
      <div className="editorial-hero-canvas min-h-[78vh] bg-[#F2F1EA] px-6 py-24">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-10 text-center shadow-sm">
          <img
            src="/hsturs-logo.svg"
            alt="HSTURS"
            className="mx-auto mb-4 h-16 w-auto object-contain"
          />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
            Invite-Only Portal
          </p>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#141614]">
            Sign in to explore the Academy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5A5E58]">
            Use your Google account to browse all published HSTU Research Society courses and resume
            your enrolled cohorts.
          </p>
          <div className="mt-7">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="dashboard_gate"
              className="btn-editorial-primary inline-flex cursor-pointer items-center justify-center rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
            />
          </div>
        </div>
      </div>
    );
  }

  // Parallel Supabase queries (zero sequential waterfall)
  const [{ data: courses }, { data: enrollmentRows }, { data: progressRows }, { data: certRows }] =
    await Promise.all([
      supabase
        .from("courses")
        .select("*, lessons(id, order_index)")
        .eq("published", true)
        .order("created_at", { ascending: false }),
      supabase.from("enrollments").select("course_id"),
      supabase
        .from("progress")
        .select("lesson_id, status")
        .eq("user_id", user.id)
        .eq("status", "completed"),
      supabase.from("certificates").select("course_id").eq("user_id", user.id)
    ]);

  const courseList = (courses as unknown as DashboardCourse[]) ?? [];
  const enrolledSet = new Set((enrollmentRows ?? []).map((e) => e.course_id));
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
    // Staff/admins can also access lessons even without an enrollments row
    const isEnrolled = enrolledSet.has(course.id) || total > 0;

    let prerequisiteTitle: string | null = null;
    if (
      isEnrolled &&
      course.prerequisite_course_id &&
      !certCourseSet.has(course.prerequisite_course_id)
    ) {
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
      prerequisiteTitle,
      isEnrolled,
      isCompleted: isEnrolled && isCourseCompleted(course)
    };
  });

  const enrolledCount = catalogItems.filter((c) => c.isEnrolled).length;
  const completedCount = catalogItems.filter((c) => c.isCompleted).length;

  return (
    <div className="editorial-hero-canvas min-h-[82vh] bg-[#F2F1EA]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Coursera-style Editorial Welcome Header */}
        <section className="relative overflow-hidden rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-6 shadow-[0_14px_38px_-24px_rgba(20,22,20,0.22)] sm:p-8">
          <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#156936] via-[#288C4E] to-transparent" />
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
                HSTURS Learning Academy · Course Catalog
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-[#141614] sm:text-4xl">
                Explore{" "}
                <span className="font-serif font-normal italic text-[#156936]">Published</span>{" "}
                Cohorts
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5A5E58]">
                Browse every published HSTU Research Society track below. Resume your enrolled
                courses immediately or inspect syllabi for upcoming cohorts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center divide-x divide-[#E2E0D6] rounded-xl border border-[#E2E0D6] bg-[#F2F1EA]/70 font-mono text-xs">
                <div className="px-3.5 py-2 text-center">
                  <div className="font-bold text-[#141614]">{catalogItems.length}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[#5A5E58]">Published</div>
                </div>
                <div className="px-3.5 py-2 text-center">
                  <div className="font-bold text-[#156936]">{enrolledCount}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[#5A5E58]">Enrolled</div>
                </div>
                <div className="px-3.5 py-2 text-center">
                  <div className="font-bold text-[#141614]">{completedCount}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[#5A5E58]">Completed</div>
                </div>
              </div>

              <Link
                href="/profile"
                className="rounded-full border border-[#CFCDBB] bg-white px-4 py-2.5 text-xs font-semibold text-[#141614] transition hover:border-[#156936] hover:text-[#156936]"
              >
                Grades &amp; Progress →
              </Link>
            </div>
          </div>
        </section>

        {catalogItems.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-8 text-sm text-[#5A5E58]">
            No published courses are available yet (
            <span className="font-mono text-xs text-[#141614]">{user.email}</span>). Check back soon
            or contact your HSTU Research Society coordinator.
          </div>
        ) : (
          <DashboardCatalog courses={catalogItems} initialQuery={initialQuery} />
        )}
      </div>
    </div>
  );
}
