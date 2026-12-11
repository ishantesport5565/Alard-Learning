"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import { computeStarsFromAccuracy } from "@/lib/storage";
import type { GameQuestionItem, MatchGameItem } from "@/types/question";

export interface GameArenaItem {
  topicId: string;
  topicTitle?: string;
  item: GameQuestionItem;
}

interface GameArenaProps {
  mode: "practice" | "challenge" | "boss";
  title: string;
  items: GameArenaItem[];
  secondsPerQuestion?: number;
  previousBest?: number;
  onMistake?: (topicId: string) => void;
  onComplete: (result: {
    correctCount: number;
    totalCount: number;
    scorePct: number;
    stars: number;
    xpEarned: number;
    mistakes: number;
  }) => void;
  onAskTutor?: (prompt: string) => void;
}

function normalizeAnswer(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^['"]|['"]$/g, "");
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function MatchBuilder({
  item,
  disabled,
  onSubmit,
}: {
  item: MatchGameItem;
  disabled: boolean;
  onSubmit: (isCorrect: boolean) => void;
}) {
  const shuffledRights = useMemo(
    () =>
      deterministicShuffle(
        item.pairs.map((p) => p.right),
        item.id + item.prompt
      ),
    [item]
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});

  useEffect(() => {
    setSelectedLeft(null);
    setMatches({});
  }, [item.id, item.prompt]);

  const handleRightTap = (rightVal: string) => {
    if (disabled || !selectedLeft) return;
    setMatches((prev) => ({ ...prev, [selectedLeft]: rightVal }));
    setSelectedLeft(null);
  };

  const allPaired = item.pairs.every((p) => Boolean(matches[p.left]));

  const handleCheck = () => {
    if (disabled || !allPaired) return;
    const correct = item.pairs.every((p) => matches[p.left] === p.right);
    onSubmit(correct);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">
        Tap an item on the left, then tap its matching partner on the right.
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-2">
          {item.pairs.map((pair) => {
            const isSelected = selectedLeft === pair.left;
            const pairedRight = matches[pair.left];
            return (
              <button
                key={pair.left}
                type="button"
                disabled={disabled}
                onClick={() =>
                  setSelectedLeft(isSelected ? null : pair.left)
                }
                className={`min-h-[48px] w-full rounded-xl border p-3 text-left text-xs font-semibold transition ${
                  isSelected
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                    : pairedRight
                    ? "border-indigo-400/60 bg-indigo-500/15 text-slate-100"
                    : "border-slate-700 bg-slate-950/70 text-slate-200"
                }`}
              >
                <div>{pair.left}</div>
                {pairedRight && (
                  <div className="mt-1 text-[11px] font-normal text-cyan-300">
                    → {pairedRight}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {shuffledRights.map((rightVal) => {
            const isUsed = Object.values(matches).includes(rightVal);
            return (
              <button
                key={rightVal}
                type="button"
                disabled={disabled || !selectedLeft}
                onClick={() => handleRightTap(rightVal)}
                className={`min-h-[48px] w-full rounded-xl border p-3 text-left text-xs transition ${
                  selectedLeft
                    ? "border-cyan-500/60 bg-slate-900 text-white hover:bg-cyan-500/15"
                    : isUsed
                    ? "border-indigo-500/40 bg-indigo-500/10 text-slate-300"
                    : "border-slate-800 bg-slate-950/50 text-slate-300"
                }`}
              >
                {rightVal}
              </button>
            );
          })}
        </div>
      </div>

      {!disabled && (
        <button
          type="button"
          disabled={!allPaired}
          onClick={handleCheck}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-indigo-500 px-4 text-sm font-bold text-white disabled:opacity-40"
        >
          Check Matches
        </button>
      )}
    </div>
  );
}

export function GameArena({
  mode,
  title,
  items,
  secondsPerQuestion = 30,
  previousBest = 0,
  onMistake,
  onComplete,
  onAskTutor,
}: GameArenaProps) {
  const isTimed = mode === "challenge" || mode === "boss";

  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [answeredState, setAnsweredState] = useState<
    null | { correct: boolean; timedOut?: boolean }
  >(null);
  const [blankInput, setBlankInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [timeLeft, setTimeLeft] = useState(secondsPerQuestion);
  const [finished, setFinished] = useState<{
    scorePct: number;
    stars: number;
    xpEarned: number;
  } | null>(null);

  const currentEntry = items[currentIdx];

  useEffect(() => {
    setCurrentIdx(0);
    setCorrectCount(0);
    setMistakes(0);
    setCombo(0);
    setAnsweredState(null);
    setBlankInput("");
    setShowHint(false);
    setTimeLeft(secondsPerQuestion);
    setFinished(null);
  }, [mode, title, items, secondsPerQuestion]);

  useEffect(() => {
    if (!isTimed || answeredState !== null || finished || !currentEntry) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setAnsweredState({ correct: false, timedOut: true });
          setMistakes((m) => m + 1);
          setCombo(0);
          onMistake?.(currentEntry.topicId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTimed, answeredState, finished, currentEntry, onMistake]);

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
        No practice questions available for this round yet.
      </div>
    );
  }

  const recordOutcome = (isCorrect: boolean) => {
    if (answeredState !== null) return;
    setAnsweredState({ correct: isCorrect });
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setCombo((c) => c + 1);
    } else {
      setMistakes((m) => m + 1);
      setCombo(0);
      onMistake?.(currentEntry.topicId);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < items.length) {
      setCurrentIdx((idx) => idx + 1);
      setAnsweredState(null);
      setBlankInput("");
      setShowHint(false);
      setTimeLeft(secondsPerQuestion);
      return;
    }

    const total = items.length;
    const scorePct = Math.round((correctCount / total) * 100);
    const stars = computeStarsFromAccuracy(scorePct);
    const baseXp = mode === "boss" ? 50 : mode === "challenge" ? 30 : 20;
    const xpEarned = baseXp + correctCount * 10;

    setFinished({ scorePct, stars, xpEarned });
    onComplete({
      correctCount,
      totalCount: total,
      scorePct,
      stars,
      xpEarned,
      mistakes,
    });
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setCorrectCount(0);
    setMistakes(0);
    setCombo(0);
    setAnsweredState(null);
    setBlankInput("");
    setShowHint(false);
    setTimeLeft(secondsPerQuestion);
    setFinished(null);
  };

  if (finished) {
    const isNewBest = finished.scorePct > previousBest;
    return (
      <section className="space-y-4 rounded-3xl border border-indigo-500/40 bg-gradient-to-b from-indigo-950/70 to-slate-900 p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
          <Trophy className="h-8 w-8" />
        </div>
        <div>
          <p className="text-xs font-bold tracking-wider text-cyan-300 uppercase">
            {mode} Complete
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-white">
            {finished.scorePct}% Accuracy
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {correctCount} of {items.length} correct · +{finished.xpEarned} XP
          </p>
          {isNewBest && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              New Personal Best!
            </span>
          )}
        </div>

        <div className="flex justify-center gap-2 py-1">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-9 w-9 ${
                s <= finished.stars
                  ? "fill-amber-400 text-amber-400"
                  : "text-slate-700"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 px-4 text-sm font-bold text-white"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Play Again</span>
        </button>
      </section>
    );
  }

  const gq = currentEntry.item;

  return (
    <section className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-cyan-300 uppercase">
            {mode} · {currentIdx + 1}/{items.length}
          </p>
          {currentEntry.topicTitle && (
            <p className="text-xs text-slate-400">{currentEntry.topicTitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {combo >= 2 && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              {combo}x Combo
            </span>
          )}
          {isTimed ? (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                timeLeft <= 7
                  ? "bg-rose-500/20 text-rose-300"
                  : "bg-slate-800 text-cyan-300"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {timeLeft}s
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
              <Clock className="h-3.5 w-3.5" />
              Untimed
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all"
          style={{ width: `${((currentIdx + 1) / items.length) * 100}%` }}
        />
      </div>

      <h3 className="text-base font-bold leading-snug text-white">
        {gq.prompt}
      </h3>

      {gq.type === "mcq" && (
        <div className="grid gap-2.5">
          {gq.options.map((opt, idx) => {
            const isCorrectOpt = idx === gq.answer_index;
            let style =
              "border-slate-700 bg-slate-950/70 text-slate-100 hover:border-indigo-400";
            if (answeredState !== null) {
              style = isCorrectOpt
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                : "border-slate-800 bg-slate-950/40 text-slate-400";
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={answeredState !== null}
                onClick={() => recordOutcome(idx === gq.answer_index)}
                className={`min-h-[50px] w-full rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${style}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {gq.type === "true_false" && (
        <div className="grid grid-cols-2 gap-3">
          {[true, false].map((val) => {
            const isCorrectVal = val === gq.answer;
            let style =
              "border-slate-700 bg-slate-950/70 text-slate-100 hover:border-indigo-400";
            if (answeredState !== null) {
              style = isCorrectVal
                ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                : "border-slate-800 bg-slate-950/40 text-slate-400";
            }
            return (
              <button
                key={String(val)}
                type="button"
                disabled={answeredState !== null}
                onClick={() => recordOutcome(val === gq.answer)}
                className={`min-h-[54px] rounded-2xl border px-4 text-sm font-bold transition ${style}`}
              >
                {val ? "True" : "False"}
              </button>
            );
          })}
        </div>
      )}

      {gq.type === "match" && (
        <MatchBuilder
          item={gq}
          disabled={answeredState !== null}
          onSubmit={recordOutcome}
        />
      )}

      {gq.type === "fill_blank" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!blankInput.trim() || answeredState !== null) return;
            const norm = normalizeAnswer(blankInput);
            const ok = gq.acceptable_answers.some(
              (acc) => normalizeAnswer(acc) === norm
            );
            recordOutcome(ok);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            value={blankInput}
            disabled={answeredState !== null}
            onChange={(e) => setBlankInput(e.target.value)}
            placeholder="Type your answer..."
            className="min-h-[50px] w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />

          <div className="flex items-center gap-2">
            {mode === "practice" && gq.hint && answeredState === null && (
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-amber-300"
              >
                <HelpCircle className="h-4 w-4" />
                <span>Hint</span>
              </button>
            )}
            {answeredState === null && (
              <button
                type="submit"
                disabled={!blankInput.trim()}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-indigo-500 px-4 text-sm font-bold text-white disabled:opacity-40"
              >
                Submit Answer
              </button>
            )}
          </div>

          {showHint && gq.hint && answeredState === null && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Hint: {gq.hint}
            </p>
          )}
        </form>
      )}

      {answeredState !== null && (
        <div
          className={`space-y-2.5 rounded-2xl border p-4 ${
            answeredState.correct
              ? "border-emerald-500/40 bg-emerald-500/10"
              : "border-rose-500/40 bg-rose-500/10"
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {answeredState.correct ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span className="text-sm text-emerald-200">
                  Nice! Spot on!
                </span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-rose-400" />
                <span className="text-sm text-rose-200">
                  {answeredState.timedOut
                    ? "Time's up! Here's the idea:"
                    : "Not quite — let's clear that up:"}
                </span>
              </>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-200">
            {gq.explanation}
          </p>

          {!answeredState.correct && gq.type === "fill_blank" && (
            <p className="text-xs font-semibold text-cyan-300">
              Accepted answer: {gq.acceptable_answers[0]}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {!answeredState.correct && onAskTutor && (
              <button
                type="button"
                onClick={() =>
                  onAskTutor(
                    `I got this question wrong: "${gq.prompt}". Can you give me a quick simple hint or explain why?`
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-cyan-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ask Aarav</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-white px-4 text-xs font-bold text-slate-950"
            >
              {currentIdx + 1 < items.length ? "Next Question →" : "Finish Round"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
