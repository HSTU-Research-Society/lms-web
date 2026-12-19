"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MarkdownKatex } from "./MarkdownKatex";
import { YouTubeTelemetryPlayer } from "./YouTubeTelemetryPlayer";
import { trackEvent } from "@/lib/ga";
import { extractYouTubeVideoId, normalizeGoogleFormUrl, normalizeVideoUrl } from "@/lib/embed";
import type { Lesson, ProgressRow } from "@/types/lms";

interface LessonPlayerProps {
  courseSlug: string;
  lesson: Lesson;
  initialProgress: ProgressRow | null;
  prevLessonId: number | null;
  nextLessonId: number | null;
}

export function LessonPlayer({
  courseSlug,
  lesson,
  initialProgress,
  prevLessonId,
  nextLessonId
}: LessonPlayerProps) {
  const [progress, setProgress] = useState<ProgressRow | null>(initialProgress);
  const [quizStarted, setQuizStarted] = useState(
    initialProgress?.status === "participated" || initialProgress?.status === "completed"
  );
  const [telegramLink, setTelegramLink] = useState<string | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Listen for Brilliant-style interactive puzzle completion via postMessage
  useEffect(() => {
    if (lesson.type !== "interactive") return;

    function onMessage(event: MessageEvent) {
      if (event.data && event.data.type === "PUZZLE_SOLVED") {
        void markComplete(typeof event.data.score === "number" ? event.data.score : undefined);
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [lesson.id, lesson.type]);

  async function callProgress(action: string, score?: number) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, score })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (data.progress) setProgress(data.progress);
      return data;
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function markComplete(score?: number) {
    const data = await callProgress("complete", score);
    if (data) {
      trackEvent("lesson_complete", {
        course_id: lesson.course_id,
        lesson_id: lesson.id,
        lesson_type: lesson.type
      });
    }
  }

  async function handleStartQuiz() {
    const data = await callProgress("start_quiz");
    if (data) {
      setQuizStarted(true);
      trackEvent("quiz_start", { course_id: lesson.course_id, lesson_id: lesson.id });
    }
  }

  async function handleInitTelegramAssignment() {
    const data = await callProgress("init_assignment");
    if (data?.telegramUrl) {
      setTelegramLink(data.telegramUrl);
      trackEvent("assignment_telegram_open", {
        course_id: lesson.course_id,
        lesson_id: lesson.id
      });
      window.open(data.telegramUrl, "_blank", "noopener,noreferrer");
    }
  }

  async function handleDriveFallback(e: React.FormEvent) {
    e.preventDefault();
    if (!driveUrl.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/assignments/drive-fallback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, driveUrl: driveUrl.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit link");
      setProgress(data.progress);
      setDriveUrl("");
      setMessage("Link forwarded to the admin group.");
      trackEvent("assignment_drive_submit", {
        course_id: lesson.course_id,
        lesson_id: lesson.id
      });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  }

  const ytVideoId = lesson.content.videoUrl
    ? extractYouTubeVideoId(lesson.content.videoUrl)
    : null;
  const embedVideoUrl = lesson.content.videoUrl ? normalizeVideoUrl(lesson.content.videoUrl) : "";
  const embedFormUrl = lesson.content.formUrl
    ? normalizeGoogleFormUrl(lesson.content.formUrl).formUrl
    : "";

  return (
    <div className="space-y-8">
      {/* Header & Status Badge */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-cobalt">
            {lesson.section_title} · {lesson.type}
          </p>
          <h1 className="phi-h2 mt-2 font-semibold text-ink">{lesson.title}</h1>
        </div>
        {progress && (
          <span
            className={`rounded-full px-3.5 py-1 font-mono text-xs font-medium capitalize ${
              progress.status === "completed"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-surface text-ink"
            }`}
          >
            {progress.status}
            {progress.score !== null &&
              ` (${progress.score}${progress.max_score ? `/${progress.max_score}` : ""})`}
          </span>
        )}
      </div>

      {/* VIDEO */}
      {lesson.type === "video" && (
        <div className="space-y-6">
          {ytVideoId ? (
            <YouTubeTelemetryPlayer
              videoId={ytVideoId}
              courseId={lesson.course_id}
              lessonId={lesson.id}
            />
          ) : embedVideoUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-200 bg-void">
              <iframe
                src={embedVideoUrl}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : null}
          {lesson.content.notes && (
            <div className="rounded-lg border border-slate-200 bg-canvas p-6">
              <MarkdownKatex content={lesson.content.notes} />
            </div>
          )}
        </div>
      )}

      {/* READING (Markdown + KaTeX) */}
      {lesson.type === "reading" && lesson.content.markdown && (
        <div className="text-base leading-[1.8] text-slate-700">
          <MarkdownKatex content={lesson.content.markdown} />
        </div>
      )}

      {/* QUIZ (Google Form + Auto-register 'participated') */}
      {lesson.type === "quiz" && (
        <div className="space-y-5 rounded-lg border border-slate-200 bg-canvas p-6">
          {!quizStarted ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-muted">
                Clicking below registers your participation and loads the quiz. Use your same
                registered Google account so your score syncs automatically.
              </p>
              <button
                onClick={handleStartQuiz}
                disabled={busy}
                className="rounded-md bg-cobalt px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
              >
                {busy ? "Starting..." : "Take Quiz"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {embedFormUrl && (
                <iframe
                  src={embedFormUrl}
                  className="h-[680px] w-full rounded-md border border-slate-200 bg-white"
                >
                  Loading quiz...
                </iframe>
              )}
              <button
                onClick={() => window.location.reload()}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-slate-surface"
              >
                I&apos;ve submitted — Refresh score
              </button>
            </div>
          )}
        </div>
      )}

      {/* ASSIGNMENT (Telegram Deep-Link + Drive Fallback) */}
      {lesson.type === "assignment" && (
        <div className="space-y-6 rounded-lg border border-slate-200 bg-canvas p-6">
          {lesson.content.instructions && <MarkdownKatex content={lesson.content.instructions} />}

          <div className="space-y-2 border-t border-slate-200 pt-5">
            <button
              onClick={handleInitTelegramAssignment}
              disabled={busy}
              className="rounded-md bg-cobalt px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
            >
              Submit Assignment via Telegram (up to 10 files, 2 GB each)
            </button>
            {telegramLink && (
              <p className="text-xs text-muted">
                Telegram didn&apos;t open?{" "}
                <a
                  href={telegramLink}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-cobalt underline"
                >
                  Open bot link
                </a>
              </p>
            )}
          </div>

          <form
            onSubmit={handleDriveFallback}
            className="space-y-2 border-t border-slate-200 pt-5"
          >
            <label className="block text-xs font-medium text-muted">
              Don&apos;t use Telegram? Paste a Google Drive link instead:
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="Paste shareable Google Drive link..."
                className="flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink focus:border-cobalt focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-slate-surface disabled:opacity-50"
              >
                Send Link
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INTERACTIVE (Brilliant-style iframe + postMessage) */}
      {lesson.type === "interactive" && (
        <div className="space-y-4">
          {lesson.content.instructions && <MarkdownKatex content={lesson.content.instructions} />}
          {lesson.content.iframeUrl && (
            <iframe
              src={lesson.content.iframeUrl}
              sandbox="allow-scripts allow-same-origin"
              className="h-[540px] w-full rounded-lg border border-slate-200 bg-white"
            />
          )}
        </div>
      )}

      {message && (
        <p className="rounded-md border border-slate-200 bg-slate-surface px-4 py-2.5 text-sm text-ink">
          {message}
        </p>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
        <div>
          {prevLessonId && (
            <Link
              href={`/courses/${courseSlug}/${prevLessonId}`}
              className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-ink transition hover:bg-slate-surface"
            >
              ← Previous
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {(lesson.type === "video" ||
            lesson.type === "reading" ||
            lesson.type === "interactive") &&
            progress?.status !== "completed" && (
              <button
                onClick={() => markComplete()}
                disabled={busy}
                className="rounded-md bg-cobalt px-5 py-2 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
              >
                Mark Complete
              </button>
            )}

          {nextLessonId && (
            <Link
              href={`/courses/${courseSlug}/${nextLessonId}`}
              className="rounded-md border border-cobalt px-4 py-2 text-sm font-semibold text-cobalt transition hover:bg-cobalt/5"
            >
              Next →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
