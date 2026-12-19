import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
  const action = body.action as string | undefined;

  if (action === "start_quiz") {
    const { data: existing } = await supabase
      .from("progress")
      .select("*")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ progress: existing });
    }

    const { data, error } = await supabase
      .from("progress")
      .insert({
        user_id: user.id,
        lesson_id: lessonId,
        status: "participated",
        started_at: new Date().toISOString()
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ progress: data });
  }

  if (action === "complete") {
    const payload: Record<string, unknown> = {
      user_id: user.id,
      lesson_id: lessonId,
      status: "completed",
      completed_at: new Date().toISOString()
    };
    if (typeof body.score === "number") payload.score = body.score;
    if (typeof body.maxScore === "number") payload.max_score = body.maxScore;

    const { data, error } = await supabase
      .from("progress")
      .upsert(payload, { onConflict: "user_id,lesson_id" })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    const { maybeIssueCertificateForLesson } = await import("@/lib/certificates");
    const certificate = await maybeIssueCertificateForLesson(user.id, lessonId);

    return NextResponse.json({ progress: data, certificate });
  }

  if (action === "init_assignment") {
    const submitToken = crypto.randomBytes(6).toString("hex"); // 12 chars (< 64-char Telegram limit)

    const { data: existing } = await supabase
      .from("progress")
      .select("*")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle();

    let progressRow = existing;
    if (existing) {
      const { data, error } = await supabase
        .from("progress")
        .update({ submit_token: submitToken, pending_telegram_msg_ids: [] })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      progressRow = data;
    } else {
      const { data, error } = await supabase
        .from("progress")
        .insert({
          user_id: user.id,
          lesson_id: lessonId,
          status: "participated",
          submit_token: submitToken
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      progressRow = data;
    }

    const botUsername = process.env.TELEGRAM_BOT_USERNAME;
    const linkBase = process.env.TELEGRAM_LINK_BASE;
    if (!botUsername || !linkBase) {
      return NextResponse.json(
        { error: "Telegram bot environment variables are not configured" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      progress: progressRow,
      telegramUrl: `${linkBase}/${botUsername}?start=${submitToken}`
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
