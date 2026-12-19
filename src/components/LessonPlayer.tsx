"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { MarkdownKatex } from "./MarkdownKatex";
import { YouTubeTelemetryPlayer } from "./YouTubeTelemetryPlayer";
import { MisconceptionCheckpoints } from "./MisconceptionCheckpoints";
import { StudentNotesDrawer } from "./StudentNotesDrawer";
import { PeerReviewPanel } from "./PeerReviewPanel";

const CodeLabBlock = dynamic(
  () => import("./CodeLabBlock").then((m) => m.CodeLabBlock),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-slate-200 bg-canvas p-6 text-xs text-muted">
        Loading interactive code lab...
      </div>
    )
  }
);
import { trackEvent } from "@/lib/ga";
import { extractYouTubeVideoId, normalizeGoogleFormUrl, normalizeVideoUrl } from "@/lib/embed";
import type { Lesson, ProgressRow } from "@/types/lms";

interface LessonPlayerProps {
  courseSlug: string;
  courseTitle?: string;
  enforceOrder?: boolean;
  lesson: Lesson;
  initialProgress: ProgressRow | null;
  prevLessonId: number | null;
  nextLessonId: number | null;
}

export function LessonPlayer({
  courseSlug,
  courseTitle,
  enforceOrder = false,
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
  const [checkInCode, setCheckInCode] = useState("");
  const [peerRefreshKey, setPeerRefreshKey] = useState(0);
  const checkpointsList = lesson.checkpoints ?? [];
  const [checkpointsCleared, setCheckpointsCleared] = useState(
    checkpointsList.length === 0 || initialProgress?.status === "completed"
  );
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
      setPeerRefreshKey((k) => k + 1);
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

  async function handleLiveCheckIn(e: React.FormEvent) {
    e.preventDefault();
    if (!checkInCode.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check_in", code: checkInCode.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check-in failed");
      if (data.progress) setProgress(data.progress);
      setCheckInCode("");
      setMessage("Attendance verified! This seminar is marked complete.");
      trackEvent("live_seminar_checkin", {
        course_id: lesson.course_id,
        lesson_id: lesson.id
      });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setBusy(false);
    }
  }

  function downloadIcs() {
    const startIso = lesson.content.startTime;
    const start = startIso ? new Date(startIso) : new Date();
    const durationMins = lesson.content.durationMinutes || 60;
    const end = new Date(start.getTime() + durationMins * 60 * 1000);

    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const escapeIcs = (s: string) =>
      s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

    const summary = courseTitle ? `${lesson.title} — ${courseTitle}` : lesson.title;
    const meetUrl = lesson.content.meetUrl || "";
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//HSTU Research Society//LMS//EN",
      "BEGIN:VEVENT",
      `UID:hsturs-lesson-${lesson.id}@lms.hsturs.me`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${escapeIcs(summary)}`,
      meetUrl ? `LOCATION:${escapeIcs(meetUrl)}` : "",
      meetUrl ? `DESCRIPTION:${escapeIcs(`Join Live Seminar: ${meetUrl}`)}` : "",
      "END:VEVENT",
      "END:VCALENDAR"
    ]
      .filter(Boolean)
      .join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lesson.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "seminar"}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
        <div className="flex items-center gap-2.5">
          <StudentNotesDrawer
            courseSlug={courseSlug}
            lessonId={lesson.id}
            lessonTitle={lesson.title}
          />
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

      {/* LIVE SEMINAR / SESSION */}
      {lesson.type === "live" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-canvas p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cobalt">
                  Live Research Seminar
                </p>
                <p className="text-base font-semibold text-ink">
                  {lesson.content.startTime
                    ? new Date(lesson.content.startTime).toLocaleString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })
                    : "Schedule TBA"}
                </p>
                <p className="text-xs text-muted">
                  Duration: {lesson.content.durationMinutes || 60} minutes
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {lesson.content.meetUrl && (
                  <a
                    href={lesson.content.meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalt-hover"
                  >
                    Join Google Meet →
                  </a>
                )}
                {lesson.content.startTime && (
                  <button
                    type="button"
                    onClick={downloadIcs}
                    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-ink transition hover:bg-slate-surface"
                  >
                    Add to Calendar (.ics)
                  </button>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5">
              {progress?.status === "completed" ? (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  ✓ Attendance verified for this live seminar.
                </div>
              ) : (
                <form onSubmit={handleLiveCheckIn} className="space-y-2.5">
                  <label className="block text-xs font-medium text-ink">
                    Attendance Check-In Code
                  </label>
                  <p className="text-xs text-muted">
                    Enter the check-in code announced by your instructor during or after the
                    session to mark attendance.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      required
                      value={checkInCode}
                      onChange={(e) => setCheckInCode(e.target.value)}
                      placeholder="Enter check-in code..."
                      className="flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm uppercase text-ink focus:border-cobalt focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-void px-5 py-2 text-sm font-semibold text-white transition hover:bg-ink disabled:opacity-50"
                    >
                      {busy ? "Verifying..." : "Verify Attendance"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {lesson.content.notes && (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <MarkdownKatex content={lesson.content.notes} />
            </div>
          )}
        </div>
      )}

      {/* STRUCTURED PEER REVIEW (Open edX ORA-Style for Assignments) */}
      {lesson.type === "assignment" && lesson.peer_review_config?.enabled && (
        <PeerReviewPanel
          lessonId={lesson.id}
          refreshKey={peerRefreshKey}
          onCompletionUnlocked={(prog) => {
            setProgress(prog);
            setMessage("All required peer reviews completed — assignment marked complete!");
          }}
        />
      )}

      {/* ZERO-BACKEND IN-BROWSER CODE LAB (Python Pyodide / R WebR WASM, lazy-loaded) */}
      {lesson.code_lab?.enabled && (
        <CodeLabBlock
          courseId={lesson.course_id}
          lessonId={lesson.id}
          lab={lesson.code_lab}
          alreadyCompleted={progress?.status === "completed"}
          onLabPassed={() => {
            if (progress?.status !== "completed" && checkpointsCleared) {
              void markComplete();
            }
          }}
        />
      )}

      {/* MISCONCEPTION-DRIVEN CHECKPOINTS (Oppia-Style) */}
      {checkpointsList.length > 0 && (
        <MisconceptionCheckpoints
          checkpoints={checkpointsList}
          alreadyCompleted={progress?.status === "completed"}
          onAllMastered={() => setCheckpointsCleared(true)}
        />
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
                disabled={busy || !checkpointsCleared}
                title={!checkpointsCleared ? "Master all concept checkpoints above first" : undefined}
                className="rounded-md bg-cobalt px-5 py-2 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {!checkpointsCleared ? "Complete Checkpoints to Unlock" : "Mark Complete"}
              </button>
            )}

          {nextLessonId &&
            (enforceOrder && progress?.status !== "completed" ? (
              <span
                title="Complete this lesson to unlock the next one"
                className="cursor-not-allowed rounded-md border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400"
              >
                🔒 Next
              </span>
            ) : (
              <Link
                href={`/courses/${courseSlug}/${nextLessonId}`}
                className="rounded-md border border-cobalt px-4 py-2 text-sm font-semibold text-cobalt transition hover:bg-cobalt/5"
              >
                Next →
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
