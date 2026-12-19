"use client";

import { useEffect, useState } from "react";
import type { PeerReviewConfig, ProgressRow } from "@/types/lms";

interface AssignedPeerItem {
  id: number;
  label: string;
  submissionUrl: string;
  submissionNote: string;
  rubricScores: Record<string, number>;
  feedback: string;
  status: "assigned" | "completed";
  completedAt: string | null;
}

interface ReceivedPeerItem {
  id: number;
  reviewerLabel: string;
  rubricScores: Record<string, number>;
  feedback: string;
  completedAt: string | null;
}

interface PeerReviewState {
  enabled: boolean;
  config?: PeerReviewConfig;
  hasSubmitted?: boolean;
  toReview?: AssignedPeerItem[];
  received?: ReceivedPeerItem[];
  averageScores?: Record<string, number>;
}

export function PeerReviewPanel({
  lessonId,
  refreshKey,
  onCompletionUnlocked
}: {
  lessonId: number;
  refreshKey: number;
  onCompletionUnlocked: (progress: ProgressRow) => void;
}) {
  const [data, setData] = useState<PeerReviewState | null>(null);
  const [loading, setLoading] = useState(true);
  const [draftScores, setDraftScores] = useState<Record<number, Record<string, number>>>({});
  const [draftFeedback, setDraftFeedback] = useState<Record<number, string>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadPeerReviews() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/peer-reviews`);
      const json = (await res.json()) as PeerReviewState;
      setData(json);
      if (json.toReview) {
        const nextScores: Record<number, Record<string, number>> = {};
        const nextFb: Record<number, string> = {};
        for (const item of json.toReview) {
          nextScores[item.id] = { ...item.rubricScores };
          nextFb[item.id] = item.feedback || "";
        }
        setDraftScores(nextScores);
        setDraftFeedback(nextFb);
      }
    } catch {
      setError("Could not load peer review details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPeerReviews();
  }, [lessonId, refreshKey]);

  async function submitReview(reviewId: number) {
    setSubmittingId(reviewId);
    setError(null);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/peer-reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewId,
          rubricScores: draftScores[reviewId] ?? {},
          feedback: draftFeedback[reviewId] ?? ""
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not submit review");
      if (json.unlockedCompletion && json.progress) {
        onCompletionUnlocked(json.progress as ProgressRow);
      }
      await loadPeerReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setSubmittingId(null);
    }
  }

  if (loading || !data?.enabled || !data.config) return null;

  const rubric = data.config.rubric ?? [];
  const required = data.config.requiredReviews || 2;
  const toReview = data.toReview ?? [];
  const received = data.received ?? [];
  const completedCount = toReview.filter((r) => r.status === "completed").length;

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cobalt">
            Structured Peer Review (ORA)
          </p>
          <h2 className="mt-1 text-base font-semibold text-ink">
            Review {required} Anonymized Classmate Submissions
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Submit your own draft above, then complete {required} peer reviews to unlock assignment
            completion and view feedback on your work.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadPeerReviews()}
          className="rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs text-ink hover:bg-slate-surface"
        >
          ↻ Refresh Peers
        </button>
      </div>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {!data.hasSubmitted ? (
        <p className="rounded-lg border border-slate-200 bg-canvas p-4 text-xs text-muted">
          Submit your own abstract/proposal above first to be matched with {required} anonymized
          classmate drafts.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">
              Your Assigned Reviews ({completedCount} / {required} completed)
            </span>
            {toReview.length < required && (
              <span className="text-amber-700">
                Waiting for more classmates to submit ({toReview.length}/{required} matched so far)
              </span>
            )}
          </div>

          {toReview.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              You&apos;re one of the first to submit! Check back shortly and click{" "}
              <strong>Refresh Peers</strong> once classmates upload their drafts.
            </div>
          ) : (
            toReview.map((item) => {
              const isDone = item.status === "completed";
              const scores = draftScores[item.id] ?? {};
              return (
                <div
                  key={item.id}
                  className="space-y-4 rounded-lg border border-slate-200 bg-canvas p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{item.label}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                        isDone
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {isDone ? "✓ Submitted" : "Pending Review"}
                    </span>
                  </div>

                  <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-xs">
                    {item.submissionUrl ? (
                      <a
                        href={item.submissionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-cobalt underline"
                      >
                        Open Anonymized Submission (Drive / PDF) →
                      </a>
                    ) : (
                      <span className="text-muted">{item.submissionNote}</span>
                    )}
                  </div>

                  {/* Rubric Criteria */}
                  <div className="space-y-3">
                    {rubric.map((crit) => {
                      const max = crit.maxScore || 5;
                      const currentScore = scores[crit.id] ?? 0;
                      return (
                        <div key={crit.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-ink">{crit.criterion}</span>
                            <span className="font-mono text-muted">
                              {currentScore > 0 ? `${currentScore} / ${max}` : `1–${max}`}
                            </span>
                          </div>
                          {crit.description && (
                            <p className="text-[11px] text-muted">{crit.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                              <button
                                key={n}
                                type="button"
                                disabled={isDone}
                                onClick={() =>
                                  setDraftScores((prev) => ({
                                    ...prev,
                                    [item.id]: { ...(prev[item.id] ?? {}), [crit.id]: n }
                                  }))
                                }
                                className={`h-8 w-8 rounded-md border font-mono text-xs font-semibold transition ${
                                  currentScore === n
                                    ? "border-cobalt bg-cobalt text-white"
                                    : "border-slate-300 bg-white text-ink hover:border-cobalt/50 disabled:opacity-60"
                                }`}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink">
                      Constructive Written Feedback
                    </label>
                    <textarea
                      rows={3}
                      disabled={isDone}
                      value={draftFeedback[item.id] ?? ""}
                      onChange={(e) =>
                        setDraftFeedback((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Highlight strengths, methodology gaps, or citation improvements..."
                      className="w-full rounded-md border border-slate-300 bg-white p-3 text-xs text-ink focus:border-cobalt focus:outline-none disabled:bg-slate-50"
                    />
                  </div>

                  {!isDone && (
                    <button
                      type="button"
                      disabled={submittingId === item.id}
                      onClick={() => void submitReview(item.id)}
                      className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:opacity-50"
                    >
                      {submittingId === item.id ? "Submitting..." : "Submit Peer Review"}
                    </button>
                  )}
                </div>
              );
            })
          )}

          {/* Received Anonymized Feedback */}
          {received.length > 0 && (
            <div className="space-y-4 border-t border-slate-200 pt-5">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Peer Feedback Received on Your Draft ({received.length})
                </h3>
                {data.averageScores && Object.keys(data.averageScores).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {rubric.map((crit) => {
                      const avg = data.averageScores?.[crit.id];
                      if (avg === undefined) return null;
                      return (
                        <span
                          key={crit.id}
                          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-medium text-emerald-800"
                        >
                          {crit.criterion}: {avg} / {crit.maxScore || 5}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {received.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-slate-200 bg-canvas p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{rev.reviewerLabel}</span>
                      <div className="flex flex-wrap gap-2 font-mono text-[11px] text-muted">
                        {rubric.map((crit) => (
                          <span key={crit.id}>
                            {crit.criterion}: {rev.rubricScores[crit.id] ?? "—"}/{crit.maxScore || 5}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">
                      {rev.feedback}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
