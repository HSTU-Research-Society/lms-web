"use client";

import Link from "next/link";
import { MarkdownKatex } from "./MarkdownKatex";

export interface StudyGuideEntry {
  lessonId: number;
  sectionTitle: string;
  lessonTitle: string;
  orderIndex: number;
  content: string;
  updatedAt: string;
}

export function StudyGuideClient({
  courseSlug,
  courseTitle,
  courseInstructor,
  entries
}: {
  courseSlug: string;
  courseTitle: string;
  courseInstructor: string;
  entries: StudyGuideEntry[];
}) {
  function downloadMarkdown() {
    const lines: string[] = [
      `# ${courseTitle} — Personal Study Guide`,
      courseInstructor ? `*Lead Mentor: ${courseInstructor}*` : "",
      `*Exported on ${new Date().toLocaleDateString()}*`,
      ""
    ];

    let lastSection = "";
    for (const entry of entries) {
      if (entry.sectionTitle !== lastSection) {
        lines.push(`## ${entry.sectionTitle}`, "");
        lastSection = entry.sectionTitle;
      }
      lines.push(`### ${entry.lessonTitle}`, "", entry.content.trim(), "");
    }

    const md = lines.join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${courseSlug}-study-guide.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-[80vh] bg-canvas py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-4xl space-y-6 px-6 print:max-w-none print:px-0">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link
            href={`/courses/${courseSlug}`}
            className="font-mono text-xs uppercase tracking-wider text-cobalt hover:underline"
          >
            ← Back to Course
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={downloadMarkdown}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-slate-surface disabled:opacity-40"
            >
              Download .md
            </button>
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={() => window.print()}
              className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-40"
            >
              Print / Save as PDF
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <article className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10 print:rounded-none print:border-0 print:p-0">
          <header className="border-b border-slate-200 pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cobalt">
              HSTU Research Society · Personal Study Guide
            </p>
            <h1 className="phi-h2 mt-2 font-semibold text-ink">{courseTitle}</h1>
            <p className="mt-2 text-xs text-muted">
              {courseInstructor || "HSTU Research Society"} · {entries.length}{" "}
              {entries.length === 1 ? "Lesson Note" : "Lesson Notes"}
            </p>
          </header>

          {entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">
              You haven&apos;t written any notes in this course yet. Open any lesson and click{" "}
              <strong className="text-ink">✎ My Notes</strong> to start building your study guide.
            </div>
          ) : (
            <div className="mt-8 space-y-8">
              {entries.map((entry, idx) => {
                const showSection =
                  idx === 0 || entries[idx - 1].sectionTitle !== entry.sectionTitle;
                return (
                  <div key={entry.lessonId} className="break-inside-avoid space-y-3">
                    {showSection && (
                      <h2 className="border-b border-slate-100 pb-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-cobalt">
                        {entry.sectionTitle}
                      </h2>
                    )}
                    <div className="space-y-2">
                      <h3 className="text-base font-semibold text-ink">{entry.lessonTitle}</h3>
                      <div className="text-sm leading-[1.8] text-slate-800">
                        <MarkdownKatex content={entry.content} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
