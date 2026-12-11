"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Laugh,
  Lightbulb,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { TeacherDrawer } from "@/components/TeacherDrawer";
import { TopicVideoPlayer } from "@/components/TopicVideoPlayer";
import {
  arePrerequisitesMet,
  getDefaultProgress,
  isTopicCompleted,
  loadProgress,
  markStageComplete,
} from "@/lib/storage";
import type { LevelStage, QuestionItem, StudentProgress } from "@/types/question";

interface LearnClientProps {
  question: QuestionItem;
  prerequisites: QuestionItem[];
}

export function LearnClient({ question, prerequisites }: LearnClientProps) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);
  const [stage, setStage] = useState<LevelStage>("learn");

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const missingPrereqs = prerequisites.filter(
    (p) => !isTopicCompleted(progress, p.id)
  );
  const prereqsReady = arePrerequisitesMet(progress, question.prerequisites);

  const handleMarkLearned = () => {
    const updated = markStageComplete(question.id, "learn", 20, 1, 100, 0);
    setProgress(updated);
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to home"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-cyan-300">
            {question.subject} · {question.chapter}
          </p>
          <h1 className="truncate text-lg font-extrabold text-white">
            {question.topic}
          </h1>
        </div>
      </header>

      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
        {(["learn", "practice", "challenge"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStage(tab)}
            className={`min-h-[44px] rounded-xl text-xs font-bold capitalize transition ${
              stage === tab
                ? "bg-indigo-500 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {missingPrereqs.length > 0 && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-amber-200">
                Learn this first
              </h2>
              <p className="text-xs text-amber-100/80">
                This topic builds on earlier basics. Tap below to master them
                first:
              </p>
              <div className="flex flex-wrap gap-2">
                {missingPrereqs.map((prereq) => (
                  <Link
                    key={prereq.id}
                    href={`/learn/${prereq.id}`}
                    className="inline-flex min-h-[40px] items-center rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200"
                  >
                    {prereq.topic} →
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {stage === "learn" && (
        <div className="space-y-4">
          {/* In-app Video Player shown before written explanation */}
          <TopicVideoPlayer
            questionId={question.id}
            videoFile={question.video_file}
            videoTitle={question.video_title}
            videoDurationSeconds={question.video_duration_seconds}
            videoThumbnail={question.video_thumbnail}
          />

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs font-semibold text-cyan-300 uppercase">
              {question.section}
              {question.marks ? ` · ${question.marks} marks` : ""}
            </p>
            <p className="mt-1.5 text-base font-semibold text-white">
              {question.question}
            </p>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-cyan-300">
              <Sparkles className="h-4 w-4" />
              Simple Explanation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {question.simple_explanation}
            </p>
          </section>

          {question.missing_basics.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <h2 className="text-sm font-bold text-indigo-300">
                Missing Basics (Quick Refresher)
              </h2>
              <ul className="mt-2 space-y-2">
                {question.missing_basics.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-sm"
                  >
                    <span className="font-semibold text-white">
                      {item.term}:{" "}
                    </span>
                    <span className="text-slate-300">{item.explanation}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-3">
            <section className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <Lightbulb className="h-4 w-4" />
                Real-Life Example
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {question.real_life_example}
              </p>
            </section>

            <section className="rounded-2xl border border-pink-500/20 bg-pink-500/5 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-pink-300">
                <Laugh className="h-4 w-4" />
                Funny Analogy
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {question.funny_example}
              </p>
            </section>
          </div>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="text-sm font-bold text-white">
              Structured Exam Answer
            </h2>
            <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
              {question.exam_answer}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-cyan-300">
              <ListChecks className="h-4 w-4" />
              Quick Revision Points
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
              {question.key_points.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </section>

          <button
            type="button"
            onClick={handleMarkLearned}
            disabled={!prereqsReady}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-40"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>Mark Learn Complete (+20 XP)</span>
          </button>
        </div>
      )}

      {stage !== "learn" && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-center">
          <p className="text-sm font-semibold text-slate-200">
            Interactive {stage} rounds will unlock once the question bank is
            loaded.
          </p>
        </section>
      )}

      <TeacherDrawer question={question} stage={stage} />
    </div>
  );
}
