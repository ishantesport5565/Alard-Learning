"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Box,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  Star,
  Swords,
} from "lucide-react";
import { SettingsButton } from "@/components/SettingsDrawer";
import { StudyIllustration } from "@/components/illustrations/StudyIllustrations";
import { sortQuestionsByDependencies } from "@/lib/dependency";
import type { SubjectGroup } from "@/lib/questions";
import {
  arePrerequisitesMet,
  getDefaultProgress,
  getTopicProgress,
  isTopicCompleted,
  loadProgress,
} from "@/lib/storage";
import type { QuestionItem, StudentProgress } from "@/types/question";

interface SubjectClientProps {
  subject: SubjectGroup;
}

export function SubjectClient({ subject }: SubjectClientProps) {
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);
  const [viewMode, setViewMode] = useState<"sections" | "3d" | "map">(
    "sections"
  );
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 8, y: -4 });

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const allSubjectQuestions = useMemo(
    () => subject.chapters.flatMap((c) => c.questions),
    [subject]
  );

  const recommendedOrder = useMemo(
    () => sortQuestionsByDependencies(allSubjectQuestions),
    [allSubjectQuestions]
  );

  const questionLookup = useMemo(
    () => new Map(allSubjectQuestions.map((q) => [q.id, q])),
    [allSubjectQuestions]
  );

  const unlocksMap = useMemo(() => {
    const map = new Map<string, QuestionItem[]>();
    for (const q of allSubjectQuestions) {
      for (const pid of q.prerequisites) {
        if (!map.has(pid)) map.set(pid, []);
        map.get(pid)!.push(q);
      }
    }
    return map;
  }, [allSubjectQuestions]);

  const completedTotal = allSubjectQuestions.filter((q) =>
    isTopicCompleted(progress, q.id)
  ).length;

  const starsTotal = allSubjectQuestions.reduce(
    (sum, q) => sum + getTopicProgress(progress, q.id).stars,
    0
  );

  const maxStars = allSubjectQuestions.length * 3;
  const pctDone =
    subject.totalQuestions > 0
      ? Math.round((completedTotal / subject.totalQuestions) * 100)
      : 0;

  const nextRecommended = recommendedOrder.find(
    (q) =>
      !isTopicCompleted(progress, q.id) &&
      arePrerequisitesMet(progress, q.prerequisites)
  );

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label="Back to home"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-cyan-300 uppercase">
              Subject Worlds
            </p>
            <h1 className="truncate text-xl font-extrabold text-white">
              {subject.subject}
            </h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StudyIllustration
            kind="chapter_map"
            className="hidden h-11 w-11 sm:block"
          />
          <SettingsButton compact />
        </div>
      </header>

      {/* Progress Map Summary */}
      <section className="space-y-3 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">
            Progress Map: {completedTotal}/{subject.totalQuestions} levels (
            {pctDone}%)
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-amber-300">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {starsTotal}/{maxStars}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all"
            style={{ width: `${pctDone}%` }}
          />
        </div>
        {nextRecommended && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <p className="truncate text-xs text-slate-300">
              Recommended next:{" "}
              <span className="font-semibold text-white">
                {nextRecommended.topic}
              </span>
            </p>
            <Link
              href={`/learn/${nextRecommended.id}`}
              className="shrink-0 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              Go →
            </Link>
          </div>
        )}
      </section>

      {/* View Switcher: Sections vs 3D Chapter Map vs Dependency Map */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
        <button
          type="button"
          onClick={() => setViewMode("sections")}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
            viewMode === "sections"
              ? "bg-indigo-500 text-white"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Sections</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode("3d")}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
            viewMode === "3d"
              ? "bg-indigo-500 text-white"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Box className="h-4 w-4" />
          <span>3D Map</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode("map")}
          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
            viewMode === "map"
              ? "bg-indigo-500 text-white"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <GitBranch className="h-4 w-4" />
          <span>Order</span>
        </button>
      </div>

      {viewMode === "3d" && (
        <section
          aria-label="3D tilted chapter map"
          className="chapter-board-perspective space-y-5"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ x: 8 - ny * 10, y: nx * 10 });
          }}
          onMouseLeave={() => setTilt({ x: 8, y: -4 })}
        >
          {subject.chapters.map((chapter, chIdx) => (
            <div
              key={chapter.slug}
              className="chapter-board-3d rounded-3xl border border-line bg-card p-5 shadow-xl"
              style={{
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              }}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-plot uppercase">
                    World {chIdx + 1} · 3D Board
                  </p>
                  <h2 className="text-base font-extrabold text-ink">
                    {chapter.chapter}
                  </h2>
                </div>
                <StudyIllustration kind="chapter_map" className="h-12 w-12" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {chapter.questions.map((q, idx) => {
                  const completed = isTopicCompleted(progress, q.id);
                  const topicProg = getTopicProgress(progress, q.id);
                  return (
                    <Link
                      key={q.id}
                      href={`/learn/${q.id}`}
                      className={`chapter-block-3d flex min-h-[88px] flex-col justify-between rounded-2xl border p-3 shadow-md ${
                        completed
                          ? "border-positive/50 bg-positive-soft/40"
                          : "border-line bg-well"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-plot">Lv {idx + 1}</span>
                        {topicProg.stars > 0 && (
                          <span className="text-amber">★ {topicProg.stars}</span>
                        )}
                      </div>
                      <p className="line-clamp-2 text-xs font-semibold text-ink">
                        {q.topic}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      )}

      {viewMode === "sections" && (
        <div className="space-y-6">
          {subject.chapters.map((chapter, chIdx) => {
            const chapterDone = chapter.questions.filter((q) =>
              isTopicCompleted(progress, q.id)
            ).length;
            const bossBest =
              progress.chapterBossBest[`${subject.slug}::${chapter.slug}`];

            return (
              <section
                key={chapter.slug}
                className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-indigo-300">
                      World {chIdx + 1} · {chapterDone}/{chapter.questions.length}{" "}
                      cleared
                    </p>
                    <h2 className="text-base font-bold text-white">
                      {chapter.chapter}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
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
                            chapter.questions.findIndex(
                              (item) => item.id === q.id
                            ) + 1;
                          const unlocked = arePrerequisitesMet(
                            progress,
                            q.prerequisites
                          );
                          const completed = isTopicCompleted(progress, q.id);
                          const topicProg = getTopicProgress(progress, q.id);

                          return (
                            <div
                              key={q.id}
                              className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-4"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-cyan-300">
                                      Level {levelNum}
                                    </span>
                                    {topicProg.bestScore > 0 && (
                                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                        Best: {topicProg.bestScore}%
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="mt-1 font-semibold text-white">
                                    {q.topic}
                                  </h4>
                                  {!unlocked && q.prerequisites.length > 0 && (
                                    <p className="mt-1 text-xs text-amber-300">
                                      Recommended first:{" "}
                                      {q.prerequisites
                                        .map(
                                          (id) =>
                                            questionLookup.get(id)?.topic || id
                                        )
                                        .join(", ")}
                                    </p>
                                  )}
                                </div>

                                <Link
                                  href={`/learn/${q.id}`}
                                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-bold text-white"
                                >
                                  {completed ? (
                                    <CheckCircle2 className="h-4 w-4" />
                                  ) : (
                                    <Play className="h-4 w-4" />
                                  )}
                                  <span>
                                    {completed ? "Review" : "Start"}
                                  </span>
                                </Link>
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

                {/* Chapter Boss Level Card */}
                <Link
                  href={`/boss/${subject.slug}/${chapter.slug}`}
                  className="flex min-h-[60px] items-center justify-between rounded-2xl border border-amber-500/35 bg-gradient-to-r from-amber-500/15 to-indigo-500/10 p-3.5 transition hover:border-amber-400"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                      <Swords className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-amber-200">
                        World {chIdx + 1} Boss Level
                      </p>
                      <p className="text-xs text-slate-400">
                        {bossBest
                          ? `Best: ${bossBest.bestScore}% (${bossBest.stars}★)`
                          : "Mixed chapter challenge"}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200">
                    Fight →
                  </span>
                </Link>
              </section>
            );
          })}
        </div>
      )}

      {viewMode === "map" && (
        <section className="space-y-3 rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
          <div>
            <h2 className="text-sm font-bold text-white">
              Recommended Learning Order ({recommendedOrder.length} Topics)
            </h2>
            <p className="text-xs text-slate-400">
              Ordered so every prerequisite is mastered before dependent topics.
            </p>
          </div>

          <div className="space-y-2.5">
            {recommendedOrder.map((q, idx) => {
              const unlocked = arePrerequisitesMet(progress, q.prerequisites);
              const completed = isTopicCompleted(progress, q.id);
              const unlocks = unlocksMap.get(q.id) ?? [];

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-cyan-300">
                        Step {idx + 1} · {q.chapter}
                      </p>
                      <h3 className="truncate text-sm font-semibold text-white">
                        {q.topic}
                      </h3>
                    </div>

                    <Link
                      href={`/learn/${q.id}`}
                      className="shrink-0 rounded-xl bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {completed ? "Done ✓" : "Learn"}
                    </Link>
                  </div>

                  {q.prerequisites.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-amber-300">Learn first:</span>
                      {q.prerequisites.map((pid) => (
                        <Link
                          key={pid}
                          href={`/learn/${pid}`}
                          className="rounded-lg bg-amber-500/15 px-2 py-0.5 text-amber-200"
                        >
                          {questionLookup.get(pid)?.topic ?? pid}
                        </Link>
                      ))}
                    </div>
                  )}

                  {unlocks.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-emerald-300">Unlocks:</span>
                      {unlocks.slice(0, 3).map((u) => (
                        <span
                          key={u.id}
                          className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-emerald-200"
                        >
                          {u.topic}
                        </span>
                      ))}
                      {unlocks.length > 3 && (
                        <span className="text-slate-400">
                          +{unlocks.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
