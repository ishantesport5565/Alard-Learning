"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Crown, Lock, Star, Swords } from "lucide-react";
import { GameArena, type GameArenaItem } from "@/components/GameArena";
import { TeacherDrawer } from "@/components/TeacherDrawer";
import type { ChapterGroup, SubjectGroup } from "@/lib/questions";
import {
  getDefaultProgress,
  isTopicCompleted,
  loadProgress,
  recordBossResult,
  recordMistake,
} from "@/lib/storage";
import type { StudentProgress } from "@/types/question";

interface BossClientProps {
  subject: SubjectGroup;
  chapter: ChapterGroup;
}

export function BossClient({ subject, chapter }: BossClientProps) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);
  const [tutorPrompt, setTutorPrompt] = useState<{
    text: string;
    id: number;
  } | null>(null);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const bossKey = `${subject.slug}::${chapter.slug}`;
  const bossBest = progress.chapterBossBest[bossKey] ?? {
    stars: 0,
    bestScore: 0,
  };

  const completedCount = chapter.questions.filter((q) =>
    isTopicCompleted(progress, q.id)
  ).length;
  const requiredCount = Math.min(
    chapter.questions.length,
    Math.max(1, Math.ceil(chapter.questions.length * 0.5))
  );
  const isUnlocked = completedCount >= requiredCount;

  // Build mixed Boss battle deck from all topics across the chapter (max 10 items)
  const bossItems: GameArenaItem[] = useMemo(() => {
    const picked: GameArenaItem[] = [];
    let round = 0;
    while (picked.length < 10 && round < 4) {
      let addedInRound = false;
      for (const q of chapter.questions) {
        if (picked.length >= 10) break;
        const gq = q.game_questions[round];
        if (gq) {
          picked.push({
            topicId: q.id,
            topicTitle: `${q.section} · ${q.topic}`,
            item: gq,
          });
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round++;
    }
    return picked;
  }, [chapter.questions]);

  const anchorQuestion = chapter.questions[0];

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/subject/${subject.slug}`}
            aria-label="Back to subject"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-amber-300 uppercase">
              Chapter Boss Battle
            </p>
            <h1 className="truncate text-lg font-extrabold text-white">
              {chapter.chapter}
            </h1>
          </div>
        </div>

        {bossBest.stars > 0 && (
          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-bold text-amber-300">
            <Crown className="h-4 w-4" />
            <span>{bossBest.bestScore}%</span>
          </div>
        )}
      </header>

      <section className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
              <Swords className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Mixed Chapter Challenge ({bossItems.length} Questions)
              </h2>
              <p className="text-xs text-slate-400">
                Personal Best: {bossBest.bestScore}% · {completedCount}/
                {chapter.questions.length} levels cleared
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-4 w-4 ${
                  s <= bossBest.stars
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-700"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {!isUnlocked ? (
        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center">
          <Lock className="mx-auto h-10 w-10 text-amber-300" />
          <h2 className="mt-3 text-lg font-bold text-white">
            Boss Gate Locked
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Complete at least {requiredCount} level
            {requiredCount === 1 ? "" : "s"} (Learn + Practice) in this chapter
            to unlock the Boss Battle! ({completedCount}/{requiredCount} ready)
          </p>
          <Link
            href={`/subject/${subject.slug}`}
            className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-indigo-500 px-5 text-sm font-bold text-white"
          >
            Back to Chapter Levels
          </Link>
        </section>
      ) : (
        <GameArena
          mode="boss"
          title={`${chapter.chapter} Boss`}
          items={bossItems}
          secondsPerQuestion={30}
          previousBest={bossBest.bestScore}
          onMistake={(tid) => setProgress(recordMistake(tid))}
          onComplete={({ scorePct, stars, xpEarned }) => {
            const updated = recordBossResult(
              bossKey,
              scorePct,
              stars,
              xpEarned
            );
            setProgress(updated);
          }}
          onAskTutor={(prompt) =>
            setTutorPrompt({ text: prompt, id: Date.now() })
          }
        />
      )}

      {anchorQuestion && (
        <TeacherDrawer
          question={anchorQuestion}
          stage="boss"
          externalPrompt={tutorPrompt}
        />
      )}
    </div>
  );
}
