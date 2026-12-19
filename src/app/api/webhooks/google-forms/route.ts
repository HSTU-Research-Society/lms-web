import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = request.headers.get("x-webhook-secret");
  if (!secret || secret !== process.env.GOOGLE_FORMS_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || (!body.formId && !body.publishedId) || !body.email) {
    return NextResponse.json({ error: "Missing formId/publishedId or email" }, { status: 400 });
  }

  const email = String(body.email).toLowerCase().trim();
  const candidateIds = [body.formId, body.publishedId]
    .map((v) => (v ? String(v).trim() : ""))
    .filter(Boolean);

  const score = typeof body.score === "number" ? body.score : Number(body.score ?? 0);
  const maxScore =
    body.maxScore !== undefined && body.maxScore !== null ? Number(body.maxScore) : null;
  const answers = Array.isArray(body.answers) ? body.answers : null;

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (!profile) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  // Match whether the course planner pasted the /edit link OR the /viewform share link
  let matchedLessonId: number | null = null;
  for (const id of candidateIds) {
    const { data: lesson } = await admin
      .from("lessons")
      .select("id")
      .eq("type", "quiz")
      .contains("content", { formId: id })
      .maybeSingle();
    if (lesson) {
      matchedLessonId = lesson.id;
      break;
    }
  }

  if (!matchedLessonId) {
    return NextResponse.json({ error: "Quiz lesson matching form not found" }, { status: 404 });
  }

  const payload: Record<string, unknown> = {
    user_id: profile.id,
    lesson_id: matchedLessonId,
    status: "completed",
    score,
    max_score: maxScore,
    completed_at: new Date().toISOString()
  };

  if (answers) {
    payload.answers = answers;
  }

  const { error } = await admin
    .from("progress")
    .upsert(payload, { onConflict: "user_id,lesson_id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { maybeIssueCertificateForLesson } = await import("@/lib/certificates");
  await maybeIssueCertificateForLesson(profile.id, matchedLessonId);

  return NextResponse.json({ ok: true });
}
