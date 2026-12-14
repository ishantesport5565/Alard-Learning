"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  BookMarked,
  ChevronRight,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { SettingsButton } from "@/components/SettingsDrawer";
import { StudyIllustration } from "@/components/illustrations/StudyIllustrations";
import { BADGE_DEFINITIONS } from "@/lib/badges";
import type { SubjectGroup } from "@/lib/questions";
import {
  getDefaultProgress,
  getTopicProgress,
  isTopicCompleted,
  loadProgress,
} from "@/lib/storage";
import type { QuestionItem, StudentProgress } from "@/types/question";

interface HomeClientProps {
  subjects: SubjectGroup[];
  questions: QuestionItem[];
}

export function HomeClient({ subjects, questions }: HomeClientProps) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const continueQuestion = progress.lastTopicId
    ? questions.find((q) => q.id === progress.lastTopicId)
    : questions[0];

  const totalCompleted = questions.filter((q) =>
    isTopicCompleted(progress, q.id)
  ).length;
  const totalStars = questions.reduce(
    (sum, q) => sum + getTopicProgress(progress, q.id).stars,
    0
  );

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <StudyIllustration kind="home" className="h-12 w-12 shrink-0" />
          <div>
            <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
              B.Tech Sem 1 · Exam Prep
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white">
              Alard Learning
            </h1>
          </div>
        </div>
        <SettingsButton compact />

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs font-bold text-amber-300">
            <Flame className="h-4 w-4" />
            <span>{progress.streakDays}d</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-2 text-xs font-bold text-indigo-300">
            <Trophy className="h-4 w-4" />
            <span>{progress.xp} XP</span>
          </div>
        </div>
      </header>

      {questions.length === 0 ? (
        <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-cyan-300">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-white">
            Question Bank Not Loaded Yet
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            This app is ready for your first-semester B.Tech question bank.
            Once the developer populates{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
              /data/questions.json
            </code>
            , your subjects, topic videos, levels, and AI tutor will appear here
            automatically.
          </p>
        </section>
      ) : (
        <>
          {continueQuestion && (
            <section className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-900 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Continue where you left off
                </span>
                <span className="truncate text-xs text-slate-400">
                  {continueQuestion.section}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold text-white">
                {continueQuestion.topic}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {continueQuestion.subject} · {continueQuestion.chapter}
              </p>
              <Link
                href={`/learn/${continueQuestion.id}`}
                className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-4 py-3 text-sm font-bold text-white transition active:scale-[0.99]"
              >
                <Play className="h-4 w-4" />
                <span>Resume Topic</span>
              </Link>
            </section>
          )}

          {/* Overall Mastery Strip */}
          <section className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 text-center">
              <p className="text-lg font-extrabold text-white">
                {totalCompleted}/{questions.length}
              </p>
              <p className="text-[11px] text-slate-400">Levels Done</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 text-center">
              <p className="inline-flex items-center gap-1 text-lg font-extrabold text-amber-300">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {totalStars}
              </p>
              <p className="text-[11px] text-slate-400">Stars Earned</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 text-center">
              <p className="text-lg font-extrabold text-cyan-300">
                {progress.badges.length}/{BADGE_DEFINITIONS.length}
              </p>
              <p className="text-[11px] text-slate-400">Badges</p>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Subjects</h2>
              <span className="text-xs text-slate-400">
                {subjects.length} subject{subjects.length === 1 ? "" : "s"} ·{" "}
                {questions.length} topics
              </span>
            </div>

            <div className="grid gap-3">
              {subjects.map((sub) => {
                const subQuestions = sub.chapters.flatMap((c) => c.questions);
                const subDone = subQuestions.filter((q) =>
                  isTopicCompleted(progress, q.id)
                ).length;
                const subPct =
                  sub.totalQuestions > 0
                    ? Math.round((subDone / sub.totalQuestions) * 100)
                    : 0;

                return (
                  <Link
                    key={sub.slug}
                    href={`/subject/${sub.slug}`}
                    className="block rounded-2xl border border-slate-800 bg-slate-900/90 p-4 transition hover:border-indigo-500/50 active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                          <BookMarked className="h-6 w-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-white">
                            {sub.subject}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {sub.chapters.length} worlds · {subDone}/
                            {sub.totalQuestions} cleared
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                        style={{ width: `${subPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Badges Showcase */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
              <Award className="h-4 w-4 text-amber-300" />
              Badges
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {BADGE_DEFINITIONS.map((badge) => {
                const earned = progress.badges.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`rounded-2xl border p-3 ${
                      earned
                        ? "border-amber-500/40 bg-amber-500/10"
                        : "border-slate-800 bg-slate-900/50 opacity-55"
                    }`}
                  >
                    <div className="text-xl">{badge.icon}</div>
                    <p className="mt-1 text-xs font-bold text-white">
                      {badge.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {badge.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
