"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Laugh,
  Lightbulb,
  ListChecks,
  Lock,
  Sparkles,
  Star,
  Swords,
} from "lucide-react";
import { GameArena } from "@/components/GameArena";
import { ListenExplanationButton } from "@/components/ListenExplanationButton";
import { TeacherDrawer } from "@/components/TeacherDrawer";
import { TopicVideoPlayer } from "@/components/TopicVideoPlayer";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { getLocalizedTopicContent } from "@/lib/localize";
import { slugify } from "@/lib/slug";
import {
  arePrerequisitesMet,
  getDefaultProgress,
  getTopicProgress,
  isTopicCompleted,
  loadProgress,
  markStageComplete,
  recordMistake,
  touchLastTopic,
} from "@/lib/storage";
import type { LevelStage, QuestionItem, StudentProgress } from "@/types/question";

interface LearnClientProps {
  question: QuestionItem;
  prerequisites: QuestionItem[];
  nextTopic?: QuestionItem | null;
}

export function LearnClient({
  question,
  prerequisites,
  nextTopic = null,
}: LearnClientProps) {
  const { language } = useLanguage();
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);
  const [stage, setStage] = useState<Exclude<LevelStage, "boss">>("learn");
  const [tutorPrompt, setTutorPrompt] = useState<{
    text: string;
    id: number;
  } | null>(null);

  const localized = useMemo(
    () => getLocalizedTopicContent(question, language),
    [question, language]
  );

  useEffect(() => {
    setProgress(touchLastTopic(question.id));
  }, [question.id]);

  const missingPrereqs = prerequisites.filter(
    (p) => !isTopicCompleted(progress, p.id)
  );
  const prereqsReady = arePrerequisitesMet(progress, question.prerequisites);
  const topicProg = getTopicProgress(progress, question.id);
  const learnedDone = topicProg.completedStages.includes("learn");
  const practiceDone = topicProg.completedStages.includes("practice");

  const arenaItems = useMemo(
    () =>
      question.game_questions.map((gq) => ({
        topicId: question.id,
        topicTitle: question.topic,
        item: {
          ...gq,
          explanation: localized.game_explanations?.[gq.id] || gq.explanation,
        },
      })),
    [question, localized]
  );

  const handleMarkLearned = () => {
    const updated = markStageComplete(question.id, "learn", 20, 0, 0, 0);
    setProgress(updated);
    setStage("practice");
  };

  const subjectSlug = slugify(question.subject);
  const chapterSlug = slugify(question.chapter);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/subject/${subjectSlug}`}
            aria-label="Back to subject"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-cyan-300">
              {question.chapter} · {question.section}
            </p>
            <h1 className="truncate text-lg font-extrabold text-white">
              {question.topic}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageToggle compact />
          {topicProg.stars > 0 && (
            <div className="flex shrink-0 items-center gap-0.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-3.5 w-3.5 ${
                    s <= topicProg.stars
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-700"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Stage Selector: Learn -> Practice -> Challenge -> Boss */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1.5">
        {(["learn", "practice", "challenge"] as const).map((tab) => {
          const isTabDone = topicProg.completedStages.includes(tab);
          const locked =
            !prereqsReady ||
            (tab === "practice" && !learnedDone) ||
            (tab === "challenge" && !practiceDone);

          return (
            <button
              key={tab}
              type="button"
              disabled={locked}
              onClick={() => setStage(tab)}
              className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl text-xs font-bold capitalize transition disabled:opacity-40 ${
                stage === tab
                  ? "bg-indigo-500 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {locked ? (
                <Lock className="h-3 w-3" />
              ) : isTabDone ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-300" />
              ) : null}
              <span>{tab}</span>
            </button>
          );
        })}

        <Link
          href={`/boss/${subjectSlug}/${chapterSlug}`}
          className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-amber-500/15 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
        >
          <Swords className="h-3.5 w-3.5" />
          <span>Boss</span>
        </Link>
      </div>

      {/* Prerequisite Gate / "Learn this first" Card */}
      {missingPrereqs.length > 0 && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-amber-200">
                Learn this first
              </h2>
              <p className="text-xs text-amber-100/80">
                Complete these prerequisite topic(s) (Learn + Practice) to
                unlock this level:
              </p>
              <div className="flex flex-wrap gap-2">
                {missingPrereqs.map((prereq) => (
                  <Link
                    key={prereq.id}
                    href={`/learn/${prereq.id}`}
                    className="inline-flex min-h-[42px] items-center rounded-xl bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/30"
                  >
                    {prereq.topic} →
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {!prereqsReady ? (
        <section className="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-center">
          <Lock className="mx-auto h-10 w-10 text-amber-300" />
          <h2 className="mt-3 text-lg font-bold text-white">Level Locked</h2>
          <p className="mt-1 text-sm text-slate-400">
            Finish the prerequisite topic(s) above first so every concept clicks
            effortlessly!
          </p>
        </section>
      ) : (
        <>
          {stage === "learn" && (
            <div className="space-y-4">
              {/* In-app Video Player shown before written explanation */}
              <TopicVideoPlayer
                questionId={question.id}
                videoFile={question.video_file}
                videoTitle={question.video_title}
                videoDurationSeconds={question.video_duration_seconds}
                videoThumbnail={question.video_thumbnail}
                videoSteps={localized.video_steps}
                captions={localized.captions}
                audioFile={localized.audio_file}
                checkpoint={localized.checkpoint}
                onProgressChange={setProgress}
              />

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <p className="text-xs font-semibold text-cyan-300 uppercase">
                  {question.section}
                  {question.marks ? ` · ${question.marks} marks` : ""}
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-base font-semibold text-white">
                  {question.question}
                </p>
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <Sparkles className="h-4 w-4" />
                  Simple Explanation
                </h2>
                <ListenExplanationButton
                  text={localized.simple_explanation}
                  audioFile={localized.audio_file}
                  sentenceTimings={localized.sentence_timings}
                  language={language}
                />
              </section>

              {localized.missing_basics.length > 0 && (
                <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                  <h2 className="text-sm font-bold text-indigo-300">
                    Missing Basics (Quick Refresher)
                  </h2>
                  <ul className="mt-2 space-y-2">
                    {localized.missing_basics.map((item, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-sm"
                      >
                        <span className="font-semibold text-white">
                          {item.term}:{" "}
                        </span>
                        <span className="text-slate-300">
                          {item.explanation}
                        </span>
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
                    {localized.real_life_example}
                  </p>
                </section>

                <section className="rounded-2xl border border-pink-500/20 bg-pink-500/5 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-pink-300">
                    <Laugh className="h-4 w-4" />
                    Funny Analogy
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                    {localized.funny_example}
                  </p>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="mb-2.5 text-sm font-bold text-white">
                  Structured Exam Answer
                </h2>
                <ListenExplanationButton
                  text={localized.exam_answer}
                  language={language}
                  preserveNewlines
                />
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <ListChecks className="h-4 w-4" />
                  Quick Revision Points
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-200">
                  {localized.key_points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </section>

              <button
                type="button"
                onClick={handleMarkLearned}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 active:scale-[0.99]"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>
                  {learnedDone
                    ? "Continue to Practice →"
                    : "Complete Learn (+20 XP) & Start Practice →"}
                </span>
              </button>
            </div>
          )}

          {stage === "practice" && (
            <div className="space-y-4">
              <GameArena
                mode="practice"
                title={question.topic}
                items={arenaItems}
                previousBest={topicProg.bestScore}
                onMistake={(tid) => setProgress(recordMistake(tid))}
                onComplete={({ scorePct, xpEarned, mistakes }) => {
                  const updated = markStageComplete(
                    question.id,
                    "practice",
                    xpEarned,
                    0,
                    scorePct,
                    mistakes
                  );
                  setProgress(updated);
                }}
                onAskTutor={(prompt) =>
                  setTutorPrompt({ text: prompt, id: Date.now() })
                }
              />

              {practiceDone && (
                <button
                  type="button"
                  onClick={() => setStage("challenge")}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-4 text-sm font-bold text-white"
                >
                  <span>Unlocked! Enter Timed Challenge</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {stage === "challenge" && (
            <div className="space-y-4">
              <GameArena
                mode="challenge"
                title={question.topic}
                items={arenaItems}
                secondsPerQuestion={25}
                previousBest={topicProg.bestScore}
                onMistake={(tid) => setProgress(recordMistake(tid))}
                onComplete={({ scorePct, stars, xpEarned, mistakes }) => {
                  const updated = markStageComplete(
                    question.id,
                    "challenge",
                    xpEarned,
                    stars,
                    scorePct,
                    mistakes
                  );
                  setProgress(updated);
                }}
                onAskTutor={(prompt) =>
                  setTutorPrompt({ text: prompt, id: Date.now() })
                }
              />

              <div className="grid gap-2 sm:grid-cols-2">
                {nextTopic && (
                  <Link
                    href={`/learn/${nextTopic.id}`}
                    className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 px-4 text-xs font-bold text-slate-950"
                  >
                    <span>Next Level: {nextTopic.topic}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href={`/boss/${subjectSlug}/${chapterSlug}`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 text-xs font-bold text-amber-300"
                >
                  <Swords className="h-4 w-4" />
                  <span>Challenge Chapter Boss</span>
                </Link>
              </div>
            </div>
          )}
        </>
      )}

      <TeacherDrawer
        question={question}
        prerequisites={prerequisites}
        stage={stage}
        externalPrompt={tutorPrompt}
      />
    </div>
  );
}
