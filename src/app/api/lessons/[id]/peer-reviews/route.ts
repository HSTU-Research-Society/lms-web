import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assignPeerReviewsForStudent } from "@/lib/peer-reviews";
import type { PeerReviewConfig } from "@/types/lms";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const lessonId = Number(id);
  if (Number.isNaN(lessonId)) {
    return NextResponse.json({ error: "Invalid lesson ID" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: lesson }, { data: ownProgress }] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, course_id, peer_review_config")
      .eq("id", lessonId)
      .maybeSingle(),
    supabase
      .from("progress")
      .select("status, submission_note")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle()
  ]);

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const config = lesson.peer_review_config as PeerReviewConfig | null;
  if (!config?.enabled) {
    return NextResponse.json({ enabled: false });
  }

  const requiredReviews = Math.max(1, Number(config.requiredReviews) || 2);
  const hasSubmitted =
    ownProgress?.status === "submitted" || ownProgress?.status === "completed";

  if (hasSubmitted) {
    await assignPeerReviewsForStudent(lessonId, lesson.course_id, user.id, requiredReviews);
  }

  const [{ data: assignedRows }, { data: receivedRows }] = await Promise.all([
    supabase
      .from("peer_reviews")
      .select("id, submission_url, submission_note, rubric_scores, feedback, status, completed_at")
      .eq("lesson_id", lessonId)
      .eq("reviewer_id", user.id)
      .order("id", { ascending: true }),
    supabase
      .from("peer_reviews")
      .select("id, rubric_scores, feedback, completed_at")
      .eq("lesson_id", lessonId)
      .eq("author_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: true })
  ]);

  const toReview = (assignedRows ?? []).map((r, i) => ({
    id: r.id,
    label: `Anonymous Peer Submission #${i + 1}`,
    submissionUrl: r.submission_url,
    submissionNote: r.submission_note,
    rubricScores: (r.rubric_scores as Record<string, number>) ?? {},
    feedback: r.feedback ?? "",
    status: r.status as "assigned" | "completed",
    completedAt: r.completed_at
  }));

  const received = (receivedRows ?? []).map((r, i) => ({
    id: r.id,
    reviewerLabel: `Peer Reviewer #${i + 1}`,
    rubricScores: (r.rubric_scores as Record<string, number>) ?? {},
    feedback: r.feedback ?? "",
    completedAt: r.completed_at
  }));

  // Compute average rubric scores across received reviews
  const averageScores: Record<string, number> = {};
  for (const crit of config.rubric ?? []) {
    const vals = received
      .map((rev) => Number(rev.rubricScores[crit.id]))
      .filter((v) => Number.isFinite(v) && v > 0);
    if (vals.length > 0) {
      averageScores[crit.id] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    }
  }

  return NextResponse.json({
    enabled: true,
    config: {
      ...config,
      requiredReviews
    },
    hasSubmitted,
    toReview,
    received,
    averageScores
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const lessonId = Number(id);
  if (Number.isNaN(lessonId)) {
    return NextResponse.json({ error: "Invalid lesson ID" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const reviewId = Number(body.reviewId);
  const rubricScores = (body.rubricScores ?? {}) as Record<string, number>;
  const feedback = typeof body.feedback === "string" ? body.feedback.trim() : "";

  if (Number.isNaN(reviewId)) {
    return NextResponse.json({ error: "Invalid reviewId" }, { status: 400 });
  }
  if (!feedback) {
    return NextResponse.json({ error: "Please include written feedback for your peer." }, { status: 400 });
  }

  const [{ data: lesson }, { data: existingReview }] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, course_id, peer_review_config")
      .eq("id", lessonId)
      .maybeSingle(),
    supabase
      .from("peer_reviews")
      .select("id, reviewer_id")
      .eq("id", reviewId)
      .eq("lesson_id", lessonId)
      .maybeSingle()
  ]);

  if (!lesson || !existingReview || existingReview.reviewer_id !== user.id) {
    return NextResponse.json({ error: "Assigned peer review not found" }, { status: 404 });
  }

  const config = lesson.peer_review_config as PeerReviewConfig | null;
  const requiredReviews = Math.max(1, Number(config?.requiredReviews) || 2);

  // Sanitize rubric scores against configured criteria
  const cleanScores: Record<string, number> = {};
  for (const crit of config?.rubric ?? []) {
    const val = Number(rubricScores[crit.id]);
    if (!Number.isFinite(val) || val < 1 || val > (crit.maxScore || 5)) {
      return NextResponse.json(
        { error: `Please score "${crit.criterion}" between 1 and ${crit.maxScore || 5}.` },
        { status: 400 }
      );
    }
    cleanScores[crit.id] = val;
  }

  const now = new Date().toISOString();
  const { error: updateErr } = await supabase
    .from("peer_reviews")
    .update({
      rubric_scores: cleanScores,
      feedback,
      status: "completed",
      completed_at: now
    })
    .eq("id", reviewId)
    .eq("reviewer_id", user.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  // Check if reviewer has completed required number of peer reviews -> unlock assignment completion
  const { count } = await supabase
    .from("peer_reviews")
    .select("id", { count: "exact", head: true })
    .eq("lesson_id", lessonId)
    .eq("reviewer_id", user.id)
    .eq("status", "completed");

  let unlockedCompletion = false;
  let updatedProgress = null;
  if ((count ?? 0) >= requiredReviews) {
    const admin = createAdminClient();
    const { data: prog } = await admin
      .from("progress")
      .update({ status: "completed", completed_at: now })
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .select("*")
      .maybeSingle();

    if (prog) {
      unlockedCompletion = true;
      updatedProgress = prog;
      const { maybeIssueCertificateForLesson } = await import("@/lib/certificates");
      await maybeIssueCertificateForLesson(user.id, lessonId);
    }
  }

  return NextResponse.json({
    ok: true,
    completedReviews: count ?? 0,
    requiredReviews,
    unlockedCompletion,
    progress: updatedProgress
  });
}
