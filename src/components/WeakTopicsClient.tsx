"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { StudyIllustration } from "@/components/illustrations/StudyIllustrations";
import { getDefaultProgress, loadProgress } from "@/lib/storage";
import type { StudentProgress } from "@/types/question";

export interface WeakTopicSummary {
  id: string;
  subject: string;
  section: string;
  topic: string;
}

export function WeakTopicsClient({ topics }: { topics: WeakTopicSummary[] }) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const weakQuestions = topics
    .map((q) => ({
      question: q,
      mistakes: progress.topics[q.id]?.mistakesCount ?? 0,
    }))
    .filter((entry) => entry.mistakes > 0)
    .sort((a, b) => b.mistakes - a.mistakes);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold text-amber-300 uppercase">
          Targeted Practice
        </p>
        <h1 className="text-2xl font-extrabold text-white">Weak Topics</h1>
        <p className="mt-1 text-sm text-slate-400">
          Topics where you made mistakes during Practice, Challenge, or Boss
          rounds. Ace a Challenge round with 0 mistakes to clear them!
        </p>
      </header>

      {weakQuestions.length === 0 ? (
        <section className="rounded-2xl border border-line bg-card p-6 text-center">
          <StudyIllustration
            kind="empty_weak"
            alt="No weak topics yet"
            className="mx-auto h-20 w-20"
          />
          <p className="mt-3 text-sm font-semibold text-ink">
            No weak topics yet. Great job!
          </p>
          <p className="mt-1 text-xs text-mid">
            Any question you miss in Practice, Challenge, or Boss battles will
            show up here for quick targeted review.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {weakQuestions.map(({ question, mistakes }) => (
            <div
              key={question.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-slate-900 p-4"
            >
              <div className="min-w-0">
                <p className="truncate text-xs text-slate-400">
                  {question.subject} · {question.section}
                </p>
                <h2 className="truncate font-bold text-white">
                  {question.topic}
                </h2>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  {mistakes} mistake{mistakes === 1 ? "" : "s"}
                </span>
              </div>
              <Link
                href={`/learn/${question.id}`}
                className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl bg-indigo-500 px-3.5 text-xs font-bold text-white"
              >
                Practice →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
