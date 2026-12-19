"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MarkdownKatex } from "./MarkdownKatex";

interface StudentNotesDrawerProps {
  courseSlug: string;
  lessonId: number;
  lessonTitle: string;
}

export function StudentNotesDrawer({
  courseSlug,
  lessonId,
  lessonTitle
}: StudentNotesDrawerProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [content, setContent] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const debounceRef = useRef<number | null>(null);
  const lastSavedRef = useRef<string>("");

  // Lazy-fetch notes only when the student opens the drawer
  useEffect(() => {
    setLoaded(false);
    setContent("");
    setStatus("idle");
    lastSavedRef.current = "";
  }, [lessonId]);

  useEffect(() => {
    if (!open || loaded) return;
    let cancelled = false;
    fetch(`/api/lessons/${lessonId}/notes`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const initial = typeof data.content === "string" ? data.content : "";
        setContent(initial);
        lastSavedRef.current = initial;
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, loaded, lessonId]);

  async function saveNow(textToSave: string) {
    setStatus("saving");
    try {
      const res = await fetch(`/api/lessons/${lessonId}/notes`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({ content: textToSave })
      });
      if (!res.ok) throw new Error("Save failed");
      lastSavedRef.current = textToSave;
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  function handleChange(next: string) {
    setContent(next);
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      if (next !== lastSavedRef.current) {
        void saveNow(next);
      }
    }, 1500);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-slate-200 bg-white px-3.5 py-1.5 font-mono text-xs font-medium text-ink transition hover:border-cobalt/50 hover:text-cobalt"
      >
        ✎ My Notes
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-void/30">
          <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cobalt">
                  Private Lesson Notes
                </p>
                <p className="truncate text-sm font-semibold text-ink">{lessonTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-muted hover:text-ink"
              >
                Close ✕
              </button>
            </div>

            {/* Write / Preview Toolbar */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-canvas px-5 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTab("write")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    tab === "write"
                      ? "bg-void text-white"
                      : "text-muted hover:bg-slate-200/60 hover:text-ink"
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setTab("preview")}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    tab === "preview"
                      ? "bg-void text-white"
                      : "text-muted hover:bg-slate-200/60 hover:text-ink"
                  }`}
                >
                  Preview (KaTeX)
                </button>
              </div>

              <span className="font-mono text-[11px] text-muted">
                {status === "saving"
                  ? "Saving..."
                  : status === "saved"
                    ? "✓ Saved"
                    : status === "error"
                      ? "Save failed"
                      : "Auto-saves"}
              </span>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {!loaded ? (
                <p className="text-xs text-muted">Loading your notes...</p>
              ) : tab === "write" ? (
                <textarea
                  value={content}
                  onChange={(e) => handleChange(e.target.value)}
                  placeholder="Write private Markdown + LaTeX notes for this lesson (e.g. $\nabla \cdot \mathbf{E} = \frac{\rho}{\varepsilon_0}$)..."
                  className="h-full min-h-[360px] w-full resize-none rounded-lg border border-slate-200 bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink focus:border-cobalt focus:outline-none"
                />
              ) : content.trim() ? (
                <div className="prose-sm text-sm leading-relaxed text-slate-800">
                  <MarkdownKatex content={content} />
                </div>
              ) : (
                <p className="text-xs text-muted">Nothing to preview yet.</p>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-canvas px-5 py-3">
              <Link
                href={`/courses/${courseSlug}/study-guide`}
                className="font-mono text-xs text-cobalt hover:underline"
              >
                Export Study Guide →
              </Link>
              <button
                type="button"
                onClick={() => void saveNow(content)}
                disabled={status === "saving"}
                className="rounded-md bg-cobalt px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:opacity-50"
              >
                Save Now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
