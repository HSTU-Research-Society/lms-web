import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lessonId, driveUrl } = await request.json();
  if (!lessonId || typeof driveUrl !== "string" || !driveUrl.trim()) {
    return NextResponse.json({ error: "Missing lessonId or driveUrl" }, { status: 400 });
  }

  const { data: lesson } = await supabase
    .from("lessons")
    .select("id, course_id, title, peer_review_config, courses(title)")
    .eq("id", Number(lessonId))
    .single();

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found or not enrolled" }, { status: 404 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", user.id)
    .single();

  const { data: progress, error } = await supabase
    .from("progress")
    .upsert(
      {
        user_id: user.id,
        lesson_id: lesson.id,
        status: "submitted",
        submission_note: driveUrl.trim(),
        completed_at: new Date().toISOString()
      },
      { onConflict: "user_id,lesson_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const apiBase = process.env.TELEGRAM_API_BASE;
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const adminGroupId = process.env.TELEGRAM_ADMIN_GROUP_ID;

  if (apiBase && botToken && adminGroupId) {
    const courseTitle =
      (lesson.courses as unknown as { title: string } | null)?.title ?? "Course";
    const text = [
      "New Assignment Submission (Drive Link)",
      `Student: ${profile?.full_name || "Learner"} (${profile?.email || user.email})`,
      `Course: ${courseTitle}`,
      `Assignment: ${lesson.title}`,
      `Link: ${driveUrl.trim()}`
    ].join("\n");

    await fetch(`${apiBase}/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: adminGroupId, text })
    });
  }

  const prConfig = lesson.peer_review_config as {
    enabled?: boolean;
    requiredReviews?: number;
  } | null;
  if (prConfig?.enabled) {
    const { assignPeerReviewsForStudent } = await import("@/lib/peer-reviews");
    await assignPeerReviewsForStudent(
      lesson.id,
      lesson.course_id,
      user.id,
      Math.max(1, Number(prConfig.requiredReviews) || 2)
    );
  }

  return NextResponse.json({ progress });
}
