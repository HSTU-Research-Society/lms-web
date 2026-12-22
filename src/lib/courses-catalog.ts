import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashboardCourseItem } from "@/components/DashboardCatalog";

interface RawCourse {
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
  published?: boolean;
  open_enrollment?: boolean;
  prerequisite_course_id?: number | null;
  lessons: { id: number; order_index: number; type: string }[] | null;
}

export async function getPublishedCatalog(
  supabase: SupabaseClient,
  userId: string
): Promise<DashboardCourseItem[]> {
  // Parallel Supabase queries (zero sequential waterfall)
  const [{ data: courses }, { data: enrollmentRows }, { data: progressRows }, { data: certRows }] =
    await Promise.all([
      supabase
        .from("courses")
        .select("*, lessons(id, order_index, type)")
        .eq("published", true)
        .order("created_at", { ascending: false }),
      supabase.from("enrollments").select("course_id"),
      supabase
        .from("progress")
        .select("lesson_id, status")
        .eq("user_id", userId)
        .eq("status", "completed"),
      supabase.from("certificates").select("course_id").eq("user_id", userId)
    ]);

  const courseList = (courses as unknown as RawCourse[]) ?? [];
  const enrolledSet = new Set((enrollmentRows ?? []).map((e) => e.course_id));
  const completedSet = new Set((progressRows ?? []).map((p) => p.lesson_id));
  const certCourseSet = new Set((certRows ?? []).map((c) => c.course_id));
  const courseById = new Map(courseList.map((c) => [c.id, c]));

  const isCourseCompleted = (c: RawCourse) => {
    if (certCourseSet.has(c.id)) return true;
    const req = (c.lessons ?? []).filter((l) => l.type !== "interactive");
    return req.length > 0 && req.every((l) => completedSet.has(l.id));
  };

  return courseList.map((course) => {
    const rawLessons = (course.lessons ?? []).slice();
    rawLessons.sort((a, b) => a.order_index - b.order_index);
    const requiredLessons = rawLessons.filter((l) => l.type !== "interactive");

    const total = requiredLessons.length;
    const completed = requiredLessons.filter((l) => completedSet.has(l.id)).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const nextLesson =
      requiredLessons.find((l) => !completedSet.has(l.id)) ?? rawLessons[0];
    const isEnrolled = enrolledSet.has(course.id) || rawLessons.length > 0;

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
      start_date: course.start_date ?? null,
      end_date: course.end_date ?? null,
      level: course.level ?? null,
      category: course.category ?? null,
      totalLessons: total,
      completedLessons: completed,
      pct,
      nextLessonId: nextLesson?.id ?? null,
      prerequisiteTitle,
      isEnrolled,
      openEnrollment: Boolean(course.open_enrollment),
      isCompleted: isEnrolled && isCourseCompleted(course)
    };
  });
}
