"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import bank from "../../../data/questions.json";
import { getDefaultProgress, loadProgress } from "@/lib/storage";
import type { QuestionBankFile, StudentProgress } from "@/types/question";

export default function WeakTopicsPage() {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const typedBank = bank as QuestionBankFile;
  const weakQuestions = (typedBank.questions ?? [])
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
          Topics where you made mistakes during practice or challenges.
        </p>
      </header>

      {weakQuestions.length === 0 ? (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm text-slate-400">
            No weak topics recorded yet. Start practicing once the question
            bank is added!
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {weakQuestions.map(({ question, mistakes }) => (
            <Link
              key={question.id}
              href={`/learn/${question.id}`}
              className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-slate-900 p-4"
            >
              <div>
                <p className="text-xs text-slate-400">{question.subject}</p>
                <h2 className="font-bold text-white">{question.topic}</h2>
              </div>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                {mistakes} mistake{mistakes === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
