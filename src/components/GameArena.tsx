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
import { CharacterPanel } from "@/components/characters/CharacterPanel";
import { FightIntroCard } from "@/components/characters/FightIntroCard";
import { AnimePortrait } from "@/components/characters/AnimePortrait";
import { CategoryEmblem } from "@/components/illustrations/CategoryEmblems";
import { StudyIllustration } from "@/components/illustrations/StudyIllustrations";
import { ListenExplanationButton } from "@/components/ListenExplanationButton";
import type {
  CharacterDefinition,
  CharacterExpression,
} from "@/lib/characters";
import { useLanguage } from "@/lib/language";
import { useSettings } from "@/lib/settings";
import { computeStarsFromAccuracy } from "@/lib/storage";
import { useAudioManager } from "@/lib/tts/audioManager";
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
  character?: CharacterDefinition;
  levelLabel?: string;
  onNextStage?: () => void;
  nextLabel?: string;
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
  character,
  levelLabel = "Level",
  onNextStage,
  nextLabel = "Next →",
  onMistake,
  onComplete,
  onAskTutor,
}: GameArenaProps) {
  const { language } = useLanguage();
  const { settings } = useSettings();
  const { stopAllAudio } = useAudioManager();
  const isTimed = mode === "challenge" || mode === "boss";
  const isBoss = mode === "boss";

  const [introDone, setIntroDone] = useState(!character);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [playerHearts, setPlayerHearts] = useState(3);
  const [bossHp, setBossHp] = useState(100);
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
    won: boolean;
  } | null>(null);

  const currentEntry = items[currentIdx];

  useEffect(() => {
    setIntroDone(!character);
    setCurrentIdx(0);
    setCorrectCount(0);
    setMistakes(0);
    setCombo(0);
    setPlayerHearts(3);
    setBossHp(100);
    setAnsweredState(null);
    setBlankInput("");
    setShowHint(false);
    setTimeLeft(secondsPerQuestion);
    setFinished(null);
  }, [mode, title, items, secondsPerQuestion, character]);

  useEffect(() => {
    if (!introDone || !isTimed || answeredState !== null || finished || !currentEntry)
      return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setAnsweredState({ correct: false, timedOut: true });
          setMistakes((m) => m + 1);
          setCombo(0);
          if (isBoss) {
            setPlayerHearts((h) => Math.max(0, h - 1));
          }
          onMistake?.(currentEntry.topicId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [introDone, isTimed, isBoss, answeredState, finished, currentEntry, onMistake]);

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-line bg-card p-6 text-center text-sm text-mid">
        No practice questions available for this round yet.
      </div>
    );
  }

  if (character && !introDone) {
    const modeLabel =
      mode === "boss"
        ? language === "hi"
          ? "बॉस फाइट"
          : "Boss Fight"
        : mode === "challenge"
          ? language === "hi"
            ? "चुनौती"
            : "Challenge"
          : language === "hi"
            ? "अभ्यास"
            : "Practice";
    return (
      <FightIntroCard
        levelLabel={levelLabel}
        modeLabel={modeLabel}
        character={character}
        language={language}
        onStart={() => setIntroDone(true)}
      />
    );
  }

  const recordOutcome = (isCorrect: boolean) => {
    if (answeredState !== null) return;
    setAnsweredState({ correct: isCorrect });
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setCombo((c) => c + 1);
      if (isBoss) {
        const dmg = Math.ceil(100 / Math.max(1, items.length));
        setBossHp((hp) => Math.max(0, hp - dmg));
      }
    } else {
      setMistakes((m) => m + 1);
      setCombo(0);
      if (isBoss) {
        setPlayerHearts((h) => Math.max(0, h - 1));
      }
      onMistake?.(currentEntry.topicId);
    }
  };

  const handleNext = () => {
    stopAllAudio();
    const outOfHearts = isBoss && playerHearts <= 0;
    if (!outOfHearts && currentIdx + 1 < items.length) {
      setCurrentIdx((idx) => idx + 1);
      setAnsweredState(null);
      setBlankInput("");
      setShowHint(false);
      setTimeLeft(secondsPerQuestion);
      return;
    }

    const total = items.length;
    const scorePct = Math.round((correctCount / total) * 100);
    const stars = outOfHearts ? 0 : computeStarsFromAccuracy(scorePct);
    const won = !outOfHearts && stars >= 1;
    const baseXp = mode === "boss" ? 50 : mode === "challenge" ? 30 : 20;
    const xpEarned = baseXp + correctCount * 10;

    setFinished({ scorePct, stars, xpEarned, won });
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
    setIntroDone(!character);
    setCurrentIdx(0);
    setCorrectCount(0);
    setMistakes(0);
    setCombo(0);
    setPlayerHearts(3);
    setBossHp(100);
    setAnsweredState(null);
    setBlankInput("");
    setShowHint(false);
    setTimeLeft(secondsPerQuestion);
    setFinished(null);
  };

  if (finished) {
    const isNewBest = finished.scorePct > previousBest;
    const charResultExpr: CharacterExpression = finished.won
      ? isBoss
        ? "lose"
        : "win"
      : isBoss
        ? "win"
        : "lose";
    const charLine = character
      ? finished.won
        ? character.dialogue[language].victory
        : character.dialogue[language].defeat
      : null;

    return (
      <section className="space-y-4 rounded-3xl border border-line bg-card p-6 text-center shadow-sm">
        <div className="mx-auto flex items-center justify-center gap-3">
          <StudyIllustration
            kind={finished.won ? "victory" : "retry"}
            alt={finished.won ? "Trophy illustration" : "Retry illustration"}
            className="h-20 w-20"
          />
          {character && (
            <AnimePortrait
              character={character}
              expression={charResultExpr}
              alt={character.display_name[language]}
              className="h-20 w-20"
            />
          )}
        </div>
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-well px-3 py-1 text-xs font-bold text-plot uppercase">
            <CategoryEmblem
              kind={mode === "boss" ? "boss" : mode === "challenge" ? "challenge" : "practice"}
              className="h-4 w-4"
            />
            <span>{mode} {finished.won ? "Victory" : "Complete"}</span>
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-ink">
            {finished.scorePct}% Accuracy
          </h2>
          <p className="mt-1 text-sm text-mid">
            {correctCount} of {items.length} correct · +{finished.xpEarned} XP
          </p>
          {isNewBest && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-positive-soft px-3 py-1 text-xs font-bold text-positive">
              <Sparkles className="h-3.5 w-3.5" />
              New Personal Best!
            </span>
          )}
        </div>

        {charLine && settings.characterReactions && (
          <blockquote className="mx-auto max-w-md rounded-xl border border-line bg-paper p-3 text-xs text-ink">
            “{charLine}”
          </blockquote>
        )}

        <div className="flex justify-center gap-2 py-1">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-9 w-9 ${
                s <= finished.stars
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted opacity-35"
              }`}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-line bg-well px-4 text-sm font-bold text-ink"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retry</span>
          </button>
          {onNextStage && (
            <button
              type="button"
              onClick={onNextStage}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-plot px-4 text-sm font-bold text-white"
            >
              <span>{nextLabel}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const gq = currentEntry.item;
  const charExpr: CharacterExpression =
    answeredState === null
      ? "idle"
      : answeredState.correct
        ? isBoss
          ? "hit"
          : "happy"
        : isBoss
          ? "happy"
          : "hit";

  const charDialogue = character
    ? answeredState === null
      ? character.dialogue[language].intro
      : answeredState.correct
        ? character.dialogue[language].correct
        : character.dialogue[language].wrong
    : "";

  return (
    <div
      className={
        character ? "grid gap-4 lg:grid-cols-[260px_1fr] lg:items-start" : ""
      }
    >
      {character && (
        <CharacterPanel
          character={character}
          expression={charExpr}
          dialogue={charDialogue}
          language={language}
          showReactions={settings.characterReactions}
          isBoss={isBoss}
          bossHp={bossHp}
          bossMaxHp={100}
          playerHearts={playerHearts}
          maxHearts={3}
        />
      )}

      <section
        className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-4"
        style={
          character ? { borderColor: `${character.accent_color}55` } : undefined
        }
      >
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

      <div className="space-y-2">
        <h3 className="text-base font-bold leading-snug text-white">
          {gq.prompt}
        </h3>
        <ListenExplanationButton
          text={gq.prompt}
          language={language}
          compact
          hideTextBody
        />
      </div>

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
          <ListenExplanationButton
            text={gq.explanation}
            language={language}
            compact
            hideTextBody
          />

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
                <span>Ask Om</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-white px-4 text-xs font-bold text-slate-950"
            >
              {isBoss && playerHearts <= 0
                ? "See Result"
                : currentIdx + 1 < items.length
                  ? "Next Question →"
                  : "Finish Round"}
            </button>
          </div>
        </div>
      )}
      </section>
    </div>
  );
}
