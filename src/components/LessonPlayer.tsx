"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MarkdownKatex } from "./MarkdownKatex";
import { trackEvent } from "@/lib/ga";
import { normalizeGoogleFormUrl, normalizeVideoUrl } from "@/lib/embed";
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
      trackEvent("lesson_complete", { course_id: lesson.course_id, lesson_id: lesson.id });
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
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setBusy(false);
    }
  }

  const embedVideoUrl = lesson.content.videoUrl ? normalizeVideoUrl(lesson.content.videoUrl) : "";
  const embedFormUrl = lesson.content.formUrl
    ? normalizeGoogleFormUrl(lesson.content.formUrl).formUrl
    : "";

  return (
    <div className="space-y-6">
      {/* Status Badge */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            {lesson.section_title} · {lesson.type}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-900">{lesson.title}</h1>
        </div>
        {progress && (
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium capitalize text-zinc-700">
            {progress.status}
            {progress.score !== null &&
              ` (${progress.score}${progress.max_score ? `/${progress.max_score}` : ""})`}
          </span>
        )}
      </div>

      {/* VIDEO */}
      {lesson.type === "video" && (
        <div className="space-y-4">
          {embedVideoUrl && (
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-zinc-200 bg-black">
              <iframe
                src={embedVideoUrl}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {lesson.content.notes && <MarkdownKatex content={lesson.content.notes} />}
        </div>
      )}

      {/* READING (Markdown + KaTeX) */}
      {lesson.type === "reading" && lesson.content.markdown && (
        <div className="rounded-lg border border-zinc-200 bg-white p-6">
          <MarkdownKatex content={lesson.content.markdown} />
        </div>
      )}

      {/* QUIZ (Google Form + Auto-register 'participated') */}
      {lesson.type === "quiz" && (
        <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6">
          {!quizStarted ? (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600">
                Clicking below registers your participation and loads the quiz. Use your same
                Google account so your score syncs automatically.
              </p>
              <button
                onClick={handleStartQuiz}
                disabled={busy}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                {busy ? "Starting..." : "Take Quiz"}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {embedFormUrl && (
                <iframe
                  src={embedFormUrl}
                  className="h-[680px] w-full rounded border border-zinc-200"
                >
                  Loading quiz...
                </iframe>
              )}
              <button
                onClick={() => window.location.reload()}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
              >
                I&apos;ve submitted — Refresh score
              </button>
            </div>
          )}
        </div>
      )}

      {/* ASSIGNMENT (Telegram Deep-Link + Drive Fallback) */}
      {lesson.type === "assignment" && (
        <div className="space-y-5 rounded-lg border border-zinc-200 bg-white p-6">
          {lesson.content.instructions && <MarkdownKatex content={lesson.content.instructions} />}

          <div className="space-y-2 border-t border-zinc-100 pt-4">
            <button
              onClick={handleInitTelegramAssignment}
              disabled={busy}
              className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
            >
              Submit Assignment via Telegram (up to 10 files, 2 GB each)
            </button>
            {telegramLink && (
              <p className="text-xs text-zinc-600">
                Telegram didn&apos;t open?{" "}
                <a href={telegramLink} target="_blank" rel="noreferrer" className="underline">
                  Open bot link
                </a>
              </p>
            )}
          </div>

          <form onSubmit={handleDriveFallback} className="space-y-2 border-t border-zinc-100 pt-4">
            <label className="block text-xs font-medium text-zinc-600">
              Don&apos;t use Telegram? Paste a Google Drive link instead:
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="Paste shareable Google Drive link..."
                className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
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
              className="h-[520px] w-full rounded-lg border border-zinc-200 bg-white"
            />
          )}
        </div>
      )}

      {message && <p className="text-sm text-zinc-700">{message}</p>}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        <div>
          {prevLessonId && (
            <Link
              href={`/courses/${courseSlug}/${prevLessonId}`}
              className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              ← Previous
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {(lesson.type === "video" || lesson.type === "reading") &&
            progress?.status !== "completed" && (
              <button
                onClick={() => markComplete()}
                disabled={busy}
                className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                Mark as Complete
              </button>
            )}

          {nextLessonId && (
            <Link
              href={`/courses/${courseSlug}/${nextLessonId}`}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
            >
              Next Lesson →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
