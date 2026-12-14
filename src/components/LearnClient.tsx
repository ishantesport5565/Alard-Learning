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
import { SettingsButton } from "@/components/SettingsDrawer";
import { TeacherDrawer } from "@/components/TeacherDrawer";
import { TopicVideoPlayer } from "@/components/TopicVideoPlayer";
import { CategoryEmblem } from "@/components/illustrations/CategoryEmblems";
import { StudyIllustration } from "@/components/illustrations/StudyIllustrations";
import { buildChallengeItems } from "@/lib/challenge";
import { getLevelCharacters } from "@/lib/characters";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { getLocalizedTopicContent } from "@/lib/localize";
import { VoiceGenderToggle } from "@/lib/settings";
import { slugify } from "@/lib/slug";
import { useAudioManager } from "@/lib/tts/audioManager";
import {
  getDefaultProgress,
  getTopicProgress,
  isTopicCompleted,
  markStageComplete,
  recordMistake,
  touchLastTopic,
} from "@/lib/storage";
import type { LevelStage, QuestionItem, StudentProgress } from "@/types/question";

interface LearnClientProps {
  question: QuestionItem;
  prerequisites: QuestionItem[];
  nextTopic?: QuestionItem | null;
  chapterQuestions?: QuestionItem[];
}

export function LearnClient({
  question,
  prerequisites,
  nextTopic = null,
  chapterQuestions = [],
}: LearnClientProps) {
  const { language } = useLanguage();
  const { stopAllAudio } = useAudioManager();
  const [progress, setProgress] = useState<StudentProgress>(getDefaultProgress);
  const [stage, setStage] = useState<LevelStage>("learn");

  const handleStageChange = (nextStage: LevelStage) => {
    if (nextStage !== stage) {
      stopAllAudio();
    }
    setStage(nextStage);
  };
  const [tutorPrompt, setTutorPrompt] = useState<{
    text: string;
    id: number;
  } | null>(null);

  const localized = useMemo(
    () => getLocalizedTopicContent(question, language),
    [question, language]
  );
  const levelChars = useMemo(
    () => getLevelCharacters(question.id),
    [question.id]
  );

  useEffect(() => {
    setProgress(touchLastTopic(question.id));
  }, [question.id]);

  const missingPrereqs = prerequisites.filter(
    (p) => !isTopicCompleted(progress, p.id)
  );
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

  const challengeItems = useMemo(
    () => buildChallengeItems(question, chapterQuestions, language),
    [question, chapterQuestions, language]
  );

  const bossItems = useMemo(() => {
    const combined = [...challengeItems, ...arenaItems.slice(0, 2)];
    const seen = new Set<string>();
    return combined
      .filter((entry) => {
        if (seen.has(entry.item.id)) return false;
        seen.add(entry.item.id);
        return true;
      })
      .slice(0, 5);
  }, [challengeItems, arenaItems]);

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
          <VoiceGenderToggle compact />
          <LanguageToggle compact />
          <SettingsButton compact />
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

      <div className="grid gap-5 lg:grid-cols-[290px_1fr] lg:items-start">
        {/* 4 Category Cards (Learn, Practice, Challenge, Boss Fight) */}
        <section
          aria-label="Level categories"
          className="grid grid-cols-2 gap-2.5 lg:grid-cols-1"
        >
          {(
            [
              {
                id: "learn" as const,
                title:
                  language === "hi"
                    ? "1. सीखें (Learn)"
                    : language === "hinglish"
                      ? "1. Learn (Samjho)"
                      : "1. Learn",
                caption:
                  language === "hi"
                    ? "वीडियो, आसान उदाहरण और Om की आवाज़"
                    : language === "hinglish"
                      ? "Video, simple examples aur Om ki voice"
                      : "Video, simple breakdown & Om's voice",
                charName: null,
              },
              {
                id: "practice" as const,
                title:
                  language === "hi"
                    ? "2. अभ्यास (Practice)"
                    : language === "hinglish"
                      ? "2. Practice"
                      : "2. Practice",
                caption:
                  language === "hi"
                    ? "आसान सवाल और तुरंत मदद"
                    : language === "hinglish"
                      ? "Easy warm-up rounds with instant hints"
                      : "Easy warm-up rounds with friendly hints",
                charName: levelChars.practice_guide.display_name[language],
              },
              {
                id: "challenge" as const,
                title:
                  language === "hi"
                    ? "3. चुनौती (Challenge)"
                    : language === "hinglish"
                      ? "3. Challenge"
                      : "3. Challenge",
                caption:
                  language === "hi"
                    ? "तेज़ टाइमर और कठिन परीक्षा सवाल"
                    : language === "hinglish"
                      ? "Timed tough questions & rival battle"
                      : "Harder timed questions vs your rival",
                charName: levelChars.challenge_rival.display_name[language],
              },
              {
                id: "boss" as const,
                title:
                  language === "hi"
                    ? "4. बॉस फाइट (Boss)"
                    : language === "hinglish"
                      ? "4. Boss Fight"
                      : "4. Boss Fight",
                caption:
                  language === "hi"
                    ? "सारे मिक्स सवालों का अंतिम मुकाबला"
                    : language === "hinglish"
                      ? "Final mixed fight — defeat the boss!"
                      : "Final mixed showdown for this level",
                charName: levelChars.boss_antagonist.display_name[language],
              },
            ] as const
          ).map((cat) => {
            const isTabDone = topicProg.completedStages.includes(cat.id);
            const active = stage === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleStageChange(cat.id)}
                className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-plot ${
                  active
                    ? "border-plot bg-card ring-2 ring-plot/30"
                    : "border-line bg-card/80 hover:border-plot/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <CategoryEmblem kind={cat.id} className="h-6 w-6 shrink-0" />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isTabDone
                        ? "bg-positive-soft text-positive"
                        : "bg-well text-mid"
                    }`}
                  >
                    {isTabDone
                      ? language === "hi"
                        ? "पूर्ण ✓"
                        : "Done ✓"
                      : language === "hi"
                        ? "उपलब्ध"
                        : "Open"}
                  </span>
                </div>

                <div className="flex w-full items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-ink">
                      {cat.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-mid">
                      {cat.caption}
                    </p>
                  </div>
                  <StudyIllustration
                    kind={cat.id}
                    className="hidden h-10 w-10 shrink-0 sm:block"
                  />
                </div>

                <div className="flex w-full items-center justify-between gap-2 pt-0.5 text-[11px]">
                  {cat.charName ? (
                    <span className="truncate font-semibold text-plot">
                      {cat.charName}
                    </span>
                  ) : (
                    <span className="text-muted">Om · Tutor</span>
                  )}
                  {cat.id !== "learn" && topicProg.bestScore > 0 && (
                    <span className="font-mono text-[10px] font-bold text-ink">
                      Best {topicProg.bestScore}%
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </section>

        <div className="space-y-4">

      {/* Recommended Prerequisite Hint (non-blocking — all levels unlocked) */}
      {missingPrereqs.length > 0 && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-2">
              <h2 className="text-sm font-bold text-amber-200">
                Learn this first (Recommended)
              </h2>
              <p className="text-xs text-amber-100/80">
                This topic builds on the concepts below — feel free to jump right in or review them first:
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

          {stage === "learn" && (
            <div className="space-y-4">
              {/* In-app Sketch-Story Video Player synced with centralized TTS */}
              <TopicVideoPlayer
                question={question}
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
                <div className="mt-2.5">
                  <ListenExplanationButton
                    text={question.question}
                    language={language}
                    compact
                    hideTextBody
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <Sparkles className="h-4 w-4" />
                  Simple Explanation
                </h2>
                <ListenExplanationButton
                  text={localized.simple_explanation}
                  spokenText={localized.voice_script}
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                      <Lightbulb className="h-4 w-4" />
                      Real-Life Example
                    </h2>
                    <ListenExplanationButton
                      text={localized.real_life_example}
                      language={language}
                      compact
                      hideTextBody
                    />
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                    {localized.real_life_example}
                  </p>
                </section>

                <section className="rounded-2xl border border-pink-500/20 bg-pink-500/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-bold text-pink-300">
                      <Laugh className="h-4 w-4" />
                      Funny Analogy
                    </h2>
                    <ListenExplanationButton
                      text={localized.funny_example}
                      language={language}
                      compact
                      hideTextBody
                    />
                  </div>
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
                character={levelChars.practice_guide}
                levelLabel={`Level ${question.order}`}
                onNextStage={() => setStage("challenge")}
                nextLabel="Next: Challenge →"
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
            </div>
          )}

          {stage === "challenge" && (
            <div className="space-y-4">
              <GameArena
                mode="challenge"
                title={`${question.topic} · Hard Challenge`}
                items={challengeItems.length > 0 ? challengeItems : arenaItems}
                secondsPerQuestion={18}
                previousBest={topicProg.bestScore}
                character={levelChars.challenge_rival}
                levelLabel={`Level ${question.order}`}
                onNextStage={() => setStage("boss")}
                nextLabel="Next: Boss Fight →"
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
            </div>
          )}

          {stage === "boss" && (
            <div className="space-y-4">
              <GameArena
                mode="boss"
                title={`${question.topic} · Boss Fight`}
                items={bossItems.length > 0 ? bossItems : arenaItems}
                secondsPerQuestion={20}
                previousBest={topicProg.bestScore}
                character={levelChars.boss_antagonist}
                levelLabel={`Level ${question.order}`}
                onMistake={(tid) => setProgress(recordMistake(tid))}
                onComplete={({ scorePct, stars, xpEarned, mistakes }) => {
                  const updated = markStageComplete(
                    question.id,
                    "boss",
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
                  <span>Full Chapter Boss</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <TeacherDrawer
        question={question}
        prerequisites={prerequisites}
        stage={stage}
        externalPrompt={tutorPrompt}
      />
    </div>
  );
}
