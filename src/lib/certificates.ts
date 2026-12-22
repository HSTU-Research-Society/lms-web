import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

function generateCertificateCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `HSTURS-${year}-${suffix}`;
}

/**
 * Checks whether a user has completed 100% of lessons in a course.
 * If yes and no certificate exists yet, automatically issues one.
 */
export async function maybeIssueCertificate(userId: string, courseId: number) {
  try {
    const admin = createAdminClient();

    // Check if already issued
    const { data: existing } = await admin
      .from("certificates")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .maybeSingle();

    if (existing) return existing;

    const [{ data: course }, { data: lessons }, { data: profile }] = await Promise.all([
      admin.from("courses").select("id, title, instructor").eq("id", courseId).single(),
      admin.from("lessons").select("id, type").eq("course_id", courseId),
      admin.from("profiles").select("full_name, email").eq("id", userId).single()
    ]);

    // Interactive lessons are optional learning practice and never block certificates
    const requiredLessonIds = (lessons ?? [])
      .filter((l) => l.type !== "interactive")
      .map((l) => l.id);
    if (!course || requiredLessonIds.length === 0) return null;

    const { data: completedRows } = await admin
      .from("progress")
      .select("lesson_id")
      .eq("user_id", userId)
      .eq("status", "completed")
      .in("lesson_id", requiredLessonIds);

    const completedUnique = new Set((completedRows ?? []).map((r) => r.lesson_id));
    if (completedUnique.size < requiredLessonIds.length) return null;

    const studentName =
      (profile?.full_name && profile.full_name.trim()) ||
      (profile?.email ? profile.email.split("@")[0] : "Research Scholar");

    const { data: created } = await admin
      .from("certificates")
      .upsert(
        {
          certificate_code: generateCertificateCode(),
          user_id: userId,
          course_id: courseId,
          student_name: studentName,
          course_title: course.title,
          instructor: course.instructor || "HSTU Research Society",
          issued_at: new Date().toISOString()
        },
        { onConflict: "user_id,course_id" }
      )
      .select("*")
      .single();

    return created ?? null;
  } catch {
    return null;
  }
}

export async function maybeIssueCertificateForLesson(userId: string, lessonId: number) {
  try {
    const admin = createAdminClient();
    const { data: lesson } = await admin
      .from("lessons")
      .select("course_id")
      .eq("id", lessonId)
      .single();

    if (!lesson?.course_id) return null;
    return await maybeIssueCertificate(userId, lesson.course_id);
  } catch {
    return null;
  }
}

/**
 * Syncs certificates for all courses the user has completed 100% of.
 */
export async function syncUserCertificates(userId: string, courseIds: number[]) {
  if (courseIds.length === 0) return;
  await Promise.all(courseIds.map((cid) => maybeIssueCertificate(userId, cid)));
}
