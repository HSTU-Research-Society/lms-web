"use client";

import { useState } from "react";
import Link from "next/link";

export interface CourseTranscriptLesson {
  id: number;
  lessonId: number;
  title: string;
  type: string;
  status: string;
  score: number | null;
  maxScore: number | null;
}

export interface CourseTranscriptGroup {
  courseId: number;
  slug: string;
  title: string;
  category: string | null;
  totalLessons: number;
  completedLessons: number;
  pct: number;
  scoredCount: number;
  avgScorePct: number | null;
  items: CourseTranscriptLesson[];
}

export function ProfileTranscript({ groups }: { groups: CourseTranscriptGroup[] }) {
  // Default open only if the student has a single course; otherwise keep all cards compact & clean
  const [openCourseId, setOpenCourseId] = useState<number | null>(
    groups.length === 1 ? groups[0].courseId : null
  );

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-muted">
        No course activity yet. Open a cohort from{" "}
        <Link href="/dashboard" className="font-semibold text-cobalt hover:underline">
          My Learning
        </Link>{" "}
        to get started.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Course Performance</h2>
          <p className="text-xs text-muted">
            Select a course to inspect its individual assessments and marks.
          </p>
        </div>
        <Link href="/dashboard" className="font-mono text-xs text-cobalt hover:underline">
          ← My Learning
        </Link>
      </div>

      {groups.map((group) => {
        const isOpen = openCourseId === group.courseId;

        return (
          <div
            key={group.courseId}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-cobalt/35"
          >
            {/* Compact Course Summary Row */}
            <button
              type="button"
              onClick={() => setOpenCourseId(isOpen ? null : group.courseId)}
              className="flex w-full flex-col gap-4 p-5 text-left sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {group.category && (
                    <span className="rounded bg-slate-surface px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cobalt">
                      {group.category}
                    </span>
                  )}
                  <span className="font-mono text-[11px] text-muted">
                    {group.completedLessons} / {group.totalLessons} completed
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-ink">{group.title}</h3>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 w-44 overflow-hidden rounded-full bg-slate-surface">
                    <div
                      className="h-full bg-cobalt transition-all"
                      style={{ width: `${group.pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-medium text-muted">{group.pct}%</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-5">
                {group.avgScorePct !== null && (
                  <div className="text-right">
                    <p className="font-mono text-base font-semibold text-cobalt">
                      {group.avgScorePct}%
                    </p>
                    <p className="text-[11px] text-muted">
                      Avg ({group.scoredCount} graded)
                    </p>
                  </div>
                )}
                <span className="rounded-md border border-slate-200 bg-canvas px-3 py-1.5 font-mono text-xs text-ink">
                  {isOpen ? "Hide ▲" : "Marks ▼"}
                </span>
              </div>
            </button>

            {/* Expanded Per-Course Breakdown */}
            {isOpen && (
              <div className="border-t border-slate-200 bg-canvas/50">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-2.5 text-xs">
                  <span className="font-mono uppercase tracking-wider text-muted">
                    Assessments &amp; Activity ({group.items.length})
                  </span>
                  <div className="flex items-center gap-4">
                    <Link
                      href={`/courses/${group.slug}/study-guide`}
                      className="font-mono text-xs font-medium text-ink hover:text-cobalt hover:underline"
                    >
                      Export Study Guide
                    </Link>
                    <Link
                      href={`/courses/${group.slug}`}
                      className="font-semibold text-cobalt hover:underline"
                    >
                      Open Course →
                    </Link>
                  </div>
                </div>

                {group.items.length === 0 ? (
                  <p className="px-5 py-5 text-xs text-muted">
                    No activity recorded in this course yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <Link
                        key={item.id}
                        href={`/courses/${group.slug}/${item.lessonId}`}
                        className="flex items-center justify-between gap-4 bg-white px-5 py-3.5 text-sm transition hover:bg-slate-surface/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{item.title}</p>
                          <p className="text-xs capitalize text-muted">{item.type}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              item.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {item.status}
                          </span>
                          <span className="w-16 text-right font-mono text-xs font-semibold text-ink">
                            {item.score !== null
                              ? `${item.score}${item.maxScore ? ` / ${item.maxScore}` : ""}`
                              : "—"}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
