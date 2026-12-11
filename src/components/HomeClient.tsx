"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookMarked,
  ChevronRight,
  Flame,
  GraduationCap,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import type { SubjectGroup } from "@/lib/questions";
import { getDefaultProgress, loadProgress } from "@/lib/storage";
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

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            B.Tech Sem 1 · Exam Prep
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white">
            Alard Learning
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300">
            <Flame className="h-4 w-4" />
            <span>{progress.streakDays}d</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-bold text-indigo-300">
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
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Continue where you left off
                </span>
                {continueQuestion.marks ? (
                  <span className="text-xs text-slate-400">
                    {continueQuestion.marks} marks
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    {continueQuestion.section}
                  </span>
                )}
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

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Subjects</h2>
              <span className="text-xs text-slate-400">
                {subjects.length} subject{subjects.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="grid gap-3">
              {subjects.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/subject/${sub.slug}`}
                  className="flex min-h-[76px] items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/90 p-4 transition hover:border-indigo-500/50 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                      <BookMarked className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {sub.subject}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {sub.chapters.length} chapter
                        {sub.chapters.length === 1 ? "" : "s"} ·{" "}
                        {sub.totalQuestions} topic
                        {sub.totalQuestions === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-500" />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
