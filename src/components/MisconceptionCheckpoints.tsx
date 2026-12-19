"use client";

import { useState } from "react";
import { MarkdownKatex } from "./MarkdownKatex";
import type { LessonCheckpoint } from "@/types/lms";

interface MisconceptionCheckpointsProps {
  checkpoints: LessonCheckpoint[];
  alreadyCompleted: boolean;
  onAllMastered: () => void;
}

export function MisconceptionCheckpoints({
  checkpoints,
  alreadyCompleted,
  onAllMastered
}: MisconceptionCheckpointsProps) {
  const [step, setStep] = useState(0);
  const [mastered, setMastered] = useState<Set<string>>(() =>
    alreadyCompleted ? new Set(checkpoints.map((c) => c.id)) : new Set()
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    misconception?: string;
    hint?: string;
  } | null>(null);

  if (checkpoints.length === 0) return null;

  const current = checkpoints[step];
  const allMastered = checkpoints.every((c) => mastered.has(c.id));

  function handleSelect(optIndex: number) {
    const opt = current.options[optIndex];
    if (!opt) return;
    setSelectedIdx(optIndex);

    if (opt.isCorrect) {
      const nextMastered = new Set(mastered);
      nextMastered.add(current.id);
      setMastered(nextMastered);
      setFeedback({ correct: true });

      if (checkpoints.every((c) => nextMastered.has(c.id))) {
        onAllMastered();
      }
    } else {
      setFeedback({
        correct: false,
        misconception:
          opt.misconception?.trim() ||
          "Not quite — revisit the concept above and check your assumptions.",
        hint: opt.hint?.trim() || undefined
      });
    }
  }

  function goToStep(nextStep: number) {
    setStep(nextStep);
    setSelectedIdx(null);
    setFeedback(null);
  }

  return (
    <section className="space-y-4 rounded-xl border border-cobalt/25 bg-canvas p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cobalt">
            Concept Checkpoints ({mastered.size} / {checkpoints.length} mastered)
          </p>
          <p className="mt-0.5 text-xs text-muted">
            Answer all checkpoints correctly to unlock lesson completion.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {checkpoints.map((cp, idx) => {
            const done = mastered.has(cp.id);
            const active = idx === step;
            return (
              <button
                key={cp.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`h-7 w-7 rounded-full font-mono text-xs font-semibold transition ${
                  done
                    ? "bg-emerald-600 text-white"
                    : active
                      ? "bg-cobalt text-white"
                      : "border border-slate-300 bg-white text-muted hover:border-cobalt/50"
                }`}
                title={`Checkpoint ${idx + 1}`}
              >
                {done ? "✓" : idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="text-sm font-medium text-ink">
          <MarkdownKatex content={current.prompt} />
        </div>

        <div className="mt-4 space-y-2.5">
          {current.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isSolvedCorrect = mastered.has(current.id) && opt.isCorrect;

            let borderCls = "border-slate-200 bg-white hover:border-cobalt/50";
            if (isSolvedCorrect || (isSelected && feedback?.correct)) {
              borderCls = "border-emerald-500 bg-emerald-50/70";
            } else if (isSelected && feedback && !feedback.correct) {
              borderCls = "border-amber-400 bg-amber-50/70";
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${borderCls}`}
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-muted">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <div className="min-w-0 flex-1 text-ink">
                  <MarkdownKatex content={opt.text} />
                </div>
              </button>
            );
          })}
        </div>

        {feedback && !feedback.correct && (
          <div className="mt-4 space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Misconception Check
            </p>
            <div className="text-sm leading-relaxed">
              <MarkdownKatex content={feedback.misconception ?? ""} />
            </div>
            {feedback.hint && (
              <div className="border-t border-amber-200 pt-2 text-xs text-amber-900">
                <strong className="font-semibold">Hint: </strong>
                <span className="inline-block align-top">
                  <MarkdownKatex content={feedback.hint} />
                </span>
              </div>
            )}
          </div>
        )}

        {(feedback?.correct || mastered.has(current.id)) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <span className="font-medium">
              {allMastered
                ? "✓ All checkpoints mastered! You can now complete this lesson."
                : "✓ Correct! Move on to the next checkpoint."}
            </span>
            {step < checkpoints.length - 1 && (
              <button
                type="button"
                onClick={() => goToStep(step + 1)}
                className="rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Next Checkpoint →
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
