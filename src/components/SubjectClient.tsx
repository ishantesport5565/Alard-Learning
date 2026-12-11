"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Lock, Play, Star } from "lucide-react";
import type { SubjectGroup } from "@/lib/questions";
import {
  arePrerequisitesMet,
  getDefaultProgress,
  getTopicProgress,
  isTopicCompleted,
  loadProgress,
} from "@/lib/storage";
import type { StudentProgress } from "@/types/question";

interface SubjectClientProps {
  subject: SubjectGroup;
}

export function SubjectClient({ subject }: SubjectClientProps) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to home"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <p className="text-xs font-semibold text-cyan-300 uppercase">
            Subject World
          </p>
          <h1 className="text-xl font-extrabold text-white">
            {subject.subject}
          </h1>
        </div>
      </header>

      <div className="space-y-6">
        {subject.chapters.map((chapter, chIdx) => (
          <section
            key={chapter.slug}
            className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-300">
                  World {chIdx + 1}
                </p>
                <h2 className="text-base font-bold text-white">
                  {chapter.chapter}
                </h2>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                {chapter.questions.length} levels
              </span>
            </div>

            <div className="space-y-4">
              {chapter.sections.map((sectionGroup) => (
                <div key={sectionGroup.slug} className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                    <h3 className="text-xs font-bold tracking-wide text-cyan-300 uppercase">
                      {sectionGroup.section}
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      {sectionGroup.questions.length} topic
                      {sectionGroup.questions.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {sectionGroup.questions.map((q) => {
                      const levelNum =
                        chapter.questions.findIndex((item) => item.id === q.id) +
                        1;
                      const unlocked = arePrerequisitesMet(
                        progress,
                        q.prerequisites
                      );
                      const completed = isTopicCompleted(progress, q.id);
                      const topicProg = getTopicProgress(progress, q.id);

                      return (
                        <div
                          key={q.id}
                          className={`rounded-2xl border p-4 ${
                            unlocked
                              ? "border-slate-700/80 bg-slate-950/70"
                              : "border-slate-800/70 bg-slate-950/30 opacity-75"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-cyan-300">
                                  Level {levelNum}
                                </span>
                                {q.marks ? (
                                  <>
                                    <span className="text-xs text-slate-500">
                                      ·
                                    </span>
                                    <span className="text-xs text-slate-400">
                                      {q.marks} marks
                                    </span>
                                  </>
                                ) : null}
                              </div>
                              <h4 className="mt-1 font-semibold text-white">
                                {q.topic}
                              </h4>
                              {!unlocked && q.prerequisites.length > 0 && (
                                <p className="mt-1 text-xs text-amber-300">
                                  Complete prerequisite topic(s) first to unlock
                                </p>
                              )}
                            </div>

                            {unlocked ? (
                              <Link
                                href={`/learn/${q.id}`}
                                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white"
                              >
                                {completed ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  <Play className="h-4 w-4" />
                                )}
                                <span>{completed ? "Review" : "Start"}</span>
                              </Link>
                            ) : (
                              <span className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs text-slate-400">
                                <Lock className="h-4 w-4" />
                                <span>Locked</span>
                              </span>
                            )}
                          </div>

                          {topicProg.stars > 0 && (
                            <div className="mt-2 flex items-center gap-1 text-amber-400">
                              {[1, 2, 3].map((star) => (
                                <Star
                                  key={star}
                                  className={`h-3.5 w-3.5 ${
                                    star <= topicProg.stars
                                      ? "fill-amber-400"
                                      : "text-slate-700"
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
