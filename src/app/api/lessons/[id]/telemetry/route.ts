import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_MILESTONES = new Set([0, 25, 50, 80]);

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
  const milestone = Number(body.milestone ?? 0);
  const rawPercent = Number(body.percent ?? milestone);
  const rawCurrentTime = Number(body.currentTime ?? 0);
  const rawDuration = Number(body.duration ?? 0);

  if (!ALLOWED_MILESTONES.has(milestone)) {
    return NextResponse.json({ error: "Invalid milestone" }, { status: 400 });
  }

  const percent = Number.isFinite(rawPercent)
    ? Math.max(0, Math.min(100, Math.round(rawPercent)))
    : 0;
  const currentTime = Number.isFinite(rawCurrentTime)
    ? Math.max(0, Math.round(rawCurrentTime))
    : 0;
  const duration = Number.isFinite(rawDuration)
    ? Math.max(0, Math.round(rawDuration))
    : 0;

  const [{ data: lesson, error: lessonErr }, { data: existing }] = await Promise.all([
    supabase.from("lessons").select("id, course_id").eq("id", lessonId).maybeSingle(),
    supabase
      .from("video_telemetry")
      .select("reached_25, reached_50, reached_80, max_percent, last_position_sec, duration_sec")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle()
  ]);

  if (lessonErr || !lesson) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  const nextMaxPercent = Math.max(existing?.max_percent ?? 0, percent, milestone);
  const payload = {
    user_id: user.id,
    course_id: lesson.course_id,
    lesson_id: lessonId,
    reached_25: Boolean(existing?.reached_25) || milestone >= 25 || nextMaxPercent >= 25,
    reached_50: Boolean(existing?.reached_50) || milestone >= 50 || nextMaxPercent >= 50,
    reached_80: Boolean(existing?.reached_80) || milestone >= 80 || nextMaxPercent >= 80,
    max_percent: nextMaxPercent,
    last_position_sec: currentTime > 0 ? currentTime : (existing?.last_position_sec ?? 0),
    duration_sec: Math.max(existing?.duration_sec ?? 0, duration),
    updated_at: new Date().toISOString()
  };

  const { error } = await supabase
    .from("video_telemetry")
    .upsert(payload, { onConflict: "user_id,lesson_id" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, milestone, maxPercent: nextMaxPercent });
}
