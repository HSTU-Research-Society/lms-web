import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ProfileTranscript,
  type CourseTranscriptGroup,
  type CourseTranscriptLesson
} from "@/components/ProfileTranscript";

interface EnrolledCourseRow {
  id: number;
  slug: string;
  title: string;
  category?: string | null;
  lessons: { id: number; order_index: number; type: string }[] | null;
}

interface ProgressRow {
  id: number;
  lesson_id: number;
  status: string;
  score: number | null;
  max_score: number | null;
  started_at: string;
  lessons: {
    id: number;
    course_id: number;
    title: string;
    type: string;
  } | null;
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) redirect("/");

  // Single parallel round-trip: profile + enrolled courses + user progress
  const [{ data: profile }, { data: courses }, { data: progress }] = await Promise.all([
    supabase.from("profiles").select("email, full_name, avatar_url").eq("id", user.id).single(),
    supabase
      .from("courses")
      .select("id, slug, title, category, lessons(id, order_index, type)")
      .order("created_at", { ascending: false }),
    supabase
      .from("progress")
      .select("id, lesson_id, status, score, max_score, started_at, lessons(id, course_id, title, type)")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
  ]);

  const courseList = (courses as unknown as EnrolledCourseRow[]) ?? [];
  const progressList = (progress as unknown as ProgressRow[]) ?? [];

  const totalCompleted = progressList.filter((r) => r.status === "completed").length;
  const allScored = progressList.filter(
    (r) => r.score !== null && r.max_score !== null && r.max_score > 0
  );
  const overallAvgPct =
    allScored.length > 0
      ? Math.round(
          allScored.reduce((sum, r) => sum + (Number(r.score) / Number(r.max_score)) * 100, 0) /
            allScored.length
        )
      : null;

  // Group progress cleanly by course (no flat transaction-history clutter)
  const groups: CourseTranscriptGroup[] = courseList.map((course) => {
    const requiredLessons = (course.lessons ?? []).filter((l) => l.type !== "interactive");
    const totalLessons = requiredLessons.length;
    const courseProgress = progressList.filter((p) => p.lessons?.course_id === course.id);
    const completedLessons = courseProgress.filter(
      (p) => p.status === "completed" && p.lessons?.type !== "interactive"
    ).length;
    const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    const scored = courseProgress.filter(
      (p) => p.score !== null && p.max_score !== null && p.max_score > 0
    );
    const avgScorePct =
      scored.length > 0
        ? Math.round(
            scored.reduce((sum, r) => sum + (Number(r.score) / Number(r.max_score)) * 100, 0) /
              scored.length
          )
        : null;

    const items: CourseTranscriptLesson[] = courseProgress.map((p) => ({
      id: p.id,
      lessonId: p.lesson_id,
      title: p.lessons?.title ?? "Lesson",
      type: p.lessons?.type ?? "lesson",
      status: p.status,
      score: p.score,
      maxScore: p.max_score
    }));

    return {
      courseId: course.id,
      slug: course.slug,
      title: course.title,
      category: course.category ?? null,
      totalLessons,
      completedLessons,
      pct,
      scoredCount: scored.length,
      avgScorePct,
      items
    };
  });

  const initials = (profile?.full_name || user.email || "HR")
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-14">
        {/* Scholar Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-4">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name || "Profile"}
                className="h-12 w-12 rounded-full border border-slate-200"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-void font-mono text-sm font-semibold text-warp-gold">
                {initials}
              </div>
            )}
            <div>
              <h1 className="text-lg font-semibold text-ink">
                {profile?.full_name || "Research Scholar"}
              </h1>
              <p className="text-sm text-muted">{profile?.email || user.email}</p>
            </div>
          </div>

          <div className="flex gap-8 text-center">
            <div>
              <p className="font-mono text-xl font-semibold text-ink">{courseList.length}</p>
              <p className="text-xs text-muted">Courses</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-ink">{totalCompleted}</p>
              <p className="text-xs text-muted">Completed</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-cobalt">
                {overallAvgPct !== null ? `${overallAvgPct}%` : "—"}
              </p>
              <p className="text-xs text-muted">Quiz Avg</p>
            </div>
          </div>
        </div>

        {/* Clean Course-Grouped Expandable Transcript */}
        <ProfileTranscript groups={groups} />
      </div>
    </div>
  );
}
