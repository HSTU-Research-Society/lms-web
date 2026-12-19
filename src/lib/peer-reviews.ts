import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Automatically assigns up to `requiredReviews` anonymized classmate submissions
 * to `reviewerId` for a peer-review-enabled assignment.
 * Uses service role so it can discover classmate submissions without exposing
 * other students' progress rows via RLS.
 */
export async function assignPeerReviewsForStudent(
  lessonId: number,
  courseId: number,
  reviewerId: string,
  requiredReviews = 2
): Promise<number> {
  const admin = createAdminClient();

  const [{ data: existingAssigned }, { data: candidateSubmissions }, { data: allLessonReviews }] =
    await Promise.all([
      admin
        .from("peer_reviews")
        .select("author_id")
        .eq("lesson_id", lessonId)
        .eq("reviewer_id", reviewerId),
      admin
        .from("progress")
        .select("user_id, submission_note, status")
        .eq("lesson_id", lessonId)
        .in("status", ["submitted", "completed"])
        .neq("user_id", reviewerId),
      admin.from("peer_reviews").select("author_id").eq("lesson_id", lessonId)
    ]);

  const alreadyAssignedAuthors = new Set((existingAssigned ?? []).map((r) => r.author_id));
  const needed = Math.max(0, requiredReviews - alreadyAssignedAuthors.size);
  if (needed === 0) return 0;

  // Prefer authors with the fewest reviews assigned so everyone gets balanced feedback
  const reviewCountByAuthor = new Map<string, number>();
  for (const r of allLessonReviews ?? []) {
    reviewCountByAuthor.set(r.author_id, (reviewCountByAuthor.get(r.author_id) ?? 0) + 1);
  }

  const eligible = (candidateSubmissions ?? [])
    .filter((sub) => !alreadyAssignedAuthors.has(sub.user_id))
    .sort(
      (a, b) =>
        (reviewCountByAuthor.get(a.user_id) ?? 0) - (reviewCountByAuthor.get(b.user_id) ?? 0)
    )
    .slice(0, needed);

  if (eligible.length === 0) return 0;

  const rows = eligible.map((sub) => {
    const note = (sub.submission_note ?? "").trim();
    const isUrl = /^https?:\/\//i.test(note);
    return {
      lesson_id: lessonId,
      course_id: courseId,
      author_id: sub.user_id,
      reviewer_id: reviewerId,
      submission_url: isUrl ? note : "",
      submission_note: note || "Submitted via Telegram",
      status: "assigned"
    };
  });

  const { error } = await admin
    .from("peer_reviews")
    .upsert(rows, { onConflict: "lesson_id,author_id,reviewer_id", ignoreDuplicates: true });

  return error ? 0 : rows.length;
}
