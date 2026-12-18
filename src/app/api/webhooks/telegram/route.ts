import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function tg(method: string, payload: Record<string, unknown>) {
  const apiBase = process.env.TELEGRAM_API_BASE!;
  const botToken = process.env.TELEGRAM_BOT_TOKEN!;
  const res = await fetch(`${apiBase}/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-telegram-bot-api-secret-token");
  if (process.env.TELEGRAM_WEBHOOK_SECRET && secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const update = await request.json().catch(() => null);
  if (!update) return NextResponse.json({ ok: true });

  const admin = createAdminClient();
  const adminGroupId = process.env.TELEGRAM_ADMIN_GROUP_ID;

  // 1. Handle "Confirm & Submit" button click
  if (update.callback_query) {
    const cb = update.callback_query;
    const data: string = cb.data ?? "";
    const chatId: number = cb.message?.chat?.id;

    if (data.startsWith("confirm:") && chatId && adminGroupId) {
      const token = data.replace("confirm:", "");
      const { data: row } = await admin
        .from("progress")
        .select(
          "id, pending_telegram_msg_ids, profiles(full_name, email), lessons(title, courses(title))"
        )
        .eq("submit_token", token)
        .maybeSingle();

      if (!row || !row.pending_telegram_msg_ids?.length) {
        await tg("answerCallbackQuery", {
          callback_query_id: cb.id,
          text: "No files attached yet. Send your files first!"
        });
        return NextResponse.json({ ok: true });
      }

      const profile = row.profiles as unknown as { full_name: string; email: string } | null;
      const lesson = row.lessons as unknown as {
        title: string;
        courses: { title: string } | null;
      } | null;

      // Send header card to admin group, then forward the actual files (up to 10, 2 GB each)
      await tg("sendMessage", {
        chat_id: adminGroupId,
        text: [
          "New Assignment Submission",
          `Student: ${profile?.full_name || "Learner"} (${profile?.email || "unknown"})`,
          `Course: ${lesson?.courses?.title || "Course"}`,
          `Assignment: ${lesson?.title || "Assignment"}`,
          `Files: ${row.pending_telegram_msg_ids.length}`
        ].join("\n")
      });

      await tg("forwardMessages", {
        chat_id: adminGroupId,
        from_chat_id: chatId,
        message_ids: row.pending_telegram_msg_ids.slice(0, 10)
      });

      await admin
        .from("progress")
        .update({
          status: "submitted",
          pending_telegram_msg_ids: [],
          submit_token: null,
          completed_at: new Date().toISOString()
        })
        .eq("id", row.id);

      await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Submitted!" });
      await tg("sendMessage", {
        chat_id: chatId,
        text: "Assignment forwarded to your instructor. Your LMS progress is now marked as Submitted."
      });
    }

    return NextResponse.json({ ok: true });
  }

  const msg = update.message;
  if (!msg?.chat?.id) return NextResponse.json({ ok: true });
  const chatId: number = msg.chat.id;
  const text: string = msg.text ?? "";

  // 2. Handle deep link: /start <submit_token>
  if (text.startsWith("/start ")) {
    const token = text.replace("/start ", "").trim();
    const { data: row } = await admin
      .from("progress")
      .select("id, lessons(title)")
      .eq("submit_token", token)
      .maybeSingle();

    if (!row) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "This submission link is invalid or expired. Please click Submit Assignment again from the LMS."
      });
      return NextResponse.json({ ok: true });
    }

    await admin
      .from("progress")
      .update({ telegram_chat_id: chatId, pending_telegram_msg_ids: [] })
      .eq("id", row.id);

    const lessonTitle = (row.lessons as unknown as { title: string } | null)?.title ?? "Assignment";
    await tg("sendMessage", {
      chat_id: chatId,
      text: `Ready for "${lessonTitle}". Send up to 10 files (up to 2 GB each), then tap Confirm & Submit below.`,
      reply_markup: {
        inline_keyboard: [[{ text: "Confirm & Submit", callback_data: `confirm:${token}` }]]
      }
    });
    return NextResponse.json({ ok: true });
  }

  // 3. Collect incoming assignment files (documents, photos, videos, audio)
  const hasMedia = Boolean(msg.document || msg.photo || msg.video || msg.audio || msg.voice);
  if (hasMedia) {
    const { data: activeRow } = await admin
      .from("progress")
      .select("id, submit_token, pending_telegram_msg_ids")
      .eq("telegram_chat_id", chatId)
      .not("submit_token", "is", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!activeRow || !activeRow.submit_token) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "Please open this bot using the Submit Assignment button on your LMS lesson page first."
      });
      return NextResponse.json({ ok: true });
    }

    const currentIds: number[] = activeRow.pending_telegram_msg_ids ?? [];
    if (currentIds.length >= 10) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "Maximum 10 files reached. Tap Confirm & Submit to forward them.",
        reply_markup: {
          inline_keyboard: [
            [{ text: "Confirm & Submit", callback_data: `confirm:${activeRow.submit_token}` }]
          ]
        }
      });
      return NextResponse.json({ ok: true });
    }

    const updatedIds = [...currentIds, msg.message_id];
    await admin
      .from("progress")
      .update({ pending_telegram_msg_ids: updatedIds })
      .eq("id", activeRow.id);

    // Only reply on the first file so multi-file albums don't spam the student
    if (updatedIds.length === 1) {
      await tg("sendMessage", {
        chat_id: chatId,
        text: "File received. Send more (up to 10 total) or tap Confirm & Submit when ready.",
        reply_markup: {
          inline_keyboard: [
            [{ text: "Confirm & Submit", callback_data: `confirm:${activeRow.submit_token}` }]
          ]
        }
      });
    }
  }

  return NextResponse.json({ ok: true });
}
