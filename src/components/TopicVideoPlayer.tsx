"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Captions,
  CheckCircle2,
  Clock,
  FileCheck2,
  Film,
  Globe,
  HelpCircle,
  Laugh,
  Lightbulb,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { resolveMediaUrl } from "@/lib/localize";
import {
  completeCheckpoint,
  getVideoPosition,
  saveVideoPosition,
} from "@/lib/storage";
import type {
  CaptionLine,
  LanguageCode,
  StudentProgress,
  VideoCheckpoint,
  VideoStep,
  VideoStepName,
} from "@/types/question";

interface TopicVideoPlayerProps {
  questionId: string;
  videoFile?: string;
  videoTitle?: string;
  videoDurationSeconds?: number;
  videoThumbnail?: string;
  videoSteps?: VideoStep[];
  captions?: CaptionLine[];
  audioFile?: string;
  checkpoint?: VideoCheckpoint;
  onProgressChange?: (progress: StudentProgress) => void;
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25] as const;

const STEP_STYLES: Record<
  VideoStepName,
  { badge: string; gradient: string; iconBg: string }
> = {
  hook: {
    badge: "bg-amber-500/20 text-amber-200 border-amber-400/40",
    gradient: "from-amber-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-amber-500/20 text-amber-300",
  },
  what_is_it: {
    badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/40",
    gradient: "from-indigo-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-indigo-500/20 text-indigo-300",
  },
  real_life: {
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
    gradient: "from-emerald-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-emerald-500/20 text-emerald-300",
  },
  funny: {
    badge: "bg-pink-500/20 text-pink-200 border-pink-400/40",
    gradient: "from-pink-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-pink-500/20 text-pink-300",
  },
  exam_point: {
    badge: "bg-cyan-500/20 text-cyan-200 border-cyan-400/40",
    gradient: "from-cyan-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-cyan-500/20 text-cyan-300",
  },
  quick_check: {
    badge: "bg-violet-500/20 text-violet-200 border-violet-400/40",
    gradient: "from-violet-950/80 via-slate-900 to-slate-950",
    iconBg: "bg-violet-500/20 text-violet-300",
  },
  recap: {
    badge: "bg-teal-500/20 text-teal-200 border-teal-400/40",
    gradient: "from-teal-950/70 via-slate-900 to-slate-950",
    iconBg: "bg-teal-500/20 text-teal-300",
  },
};

function StepIcon({ step }: { step: VideoStepName }) {
  switch (step) {
    case "hook":
      return <Sparkles className="h-7 w-7" />;
    case "what_is_it":
      return <Lightbulb className="h-7 w-7" />;
    case "real_life":
      return <Globe className="h-7 w-7" />;
    case "funny":
      return <Laugh className="h-7 w-7" />;
    case "exam_point":
      return <FileCheck2 className="h-7 w-7" />;
    case "quick_check":
      return <HelpCircle className="h-7 w-7" />;
    case "recap":
      return <CheckCircle2 className="h-7 w-7" />;
  }
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function renderHighlightedCaption(text: string, terms?: string[]) {
  if (!terms || terms.length === 0) return text;
  const escaped = terms
    .filter((t) => t.trim().length > 0)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return text;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const isMatch = terms.some(
      (t) => t.toLowerCase() === part.toLowerCase()
    );
    return isMatch ? (
      <span
        key={idx}
        className="rounded bg-amber-400/25 px-1 font-bold text-amber-200"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    );
  });
}

export function TopicVideoPlayer({
  questionId,
  videoFile,
  videoTitle,
  videoDurationSeconds = 0,
  videoThumbnail,
  videoSteps = [],
  captions = [],
  audioFile,
  checkpoint,
  onProgressChange,
}: TopicVideoPlayerProps) {
  const { language } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoDurationSeconds);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);

  // Interactive Quick Check state
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [checkpointPaused, setCheckpointPaused] = useState(false);
  const [checkpointSolved, setCheckpointSolved] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkpointXpMessage, setCheckpointXpMessage] = useState<string | null>(
    null
  );

  const hasSteps = videoSteps.length > 0;
  const resolvedVideo = resolveMediaUrl(videoFile);
  const resolvedAudio = resolveMediaUrl(audioFile);
  const hasMp4 = Boolean(resolvedVideo);

  const totalStepDuration = useMemo(() => {
    if (!hasSteps) return videoDurationSeconds;
    const last = videoSteps[videoSteps.length - 1];
    return Math.max(1, last.end_seconds || videoDurationSeconds || 60);
  }, [hasSteps, videoSteps, videoDurationSeconds]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Load saved resume position
  useEffect(() => {
    if (!hasSteps && !hasMp4) return;
    const saved = getVideoPosition(questionId);
    if (saved > 1) {
      setResumedFrom(saved);
    }
  }, [hasSteps, hasMp4, questionId]);

  // Reset playback cleanly when language switches inside the player
  useEffect(() => {
    if (!hasSteps) return;
    setIsPlaying(false);
    setCheckpointPaused(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setCurrentTime(0);
    setActiveStepIdx(0);
  }, [language, hasSteps]);

  // Fallback timer if interactive steps exist without MP3 audio
  useEffect(() => {
    if (!hasSteps || resolvedAudio || !isPlaying || checkpointPaused) return;
    const speed = PLAYBACK_SPEEDS[speedIndex];
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= totalStepDuration) {
          setIsPlaying(false);
          saveVideoPosition(questionId, 0);
          return totalStepDuration;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [
    hasSteps,
    resolvedAudio,
    isPlaying,
    checkpointPaused,
    speedIndex,
    totalStepDuration,
    questionId,
  ]);

  // Sync active step & auto-pause at Quick check
  useEffect(() => {
    if (!hasSteps) return;

    const quickCheckIndex = videoSteps.findIndex(
      (s) => s.step_name === "quick_check"
    );

    if (
      quickCheckIndex !== -1 &&
      !checkpointSolved &&
      !checkpointPaused &&
      isPlaying
    ) {
      const qcStart = videoSteps[quickCheckIndex].start_seconds;
      if (currentTime >= qcStart - 0.15) {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);
        setCheckpointPaused(true);
        setActiveStepIdx(quickCheckIndex);
        return;
      }
    }

    if (checkpointPaused && quickCheckIndex !== -1) {
      setActiveStepIdx(quickCheckIndex);
      return;
    }

    const foundIdx = videoSteps.findIndex(
      (s) =>
        s.step_name !== "quick_check" &&
        currentTime >= s.start_seconds &&
        currentTime < s.end_seconds
    );
    if (foundIdx !== -1) {
      setActiveStepIdx(foundIdx);
    } else if (currentTime >= totalStepDuration && videoSteps.length > 0) {
      setActiveStepIdx(videoSteps.length - 1);
    }
  }, [
    currentTime,
    hasSteps,
    videoSteps,
    checkpointSolved,
    checkpointPaused,
    isPlaying,
    totalStepDuration,
  ]);

  if (!hasSteps && !hasMp4) {
    return (
      <section
        aria-label="Topic video placeholder"
        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <Film className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                  Video coming soon
                </span>
                {videoDurationSeconds > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(videoDurationSeconds)}
                  </span>
                )}
              </div>
              <p className="mt-1 truncate text-sm font-medium text-slate-200">
                {videoTitle || "Quick visual explainer"}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                Use the Listen button and simple explanation below right away.
              </p>
            </div>
          </div>
          <LanguageToggle compact />
        </div>
      </section>
    );
  }

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el?.requestFullscreen) {
        await el.requestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  // Interactive 7-step Animated Player
  if (hasSteps) {
    const currentStep = videoSteps[activeStepIdx] ?? videoSteps[0];
    const style = STEP_STYLES[currentStep.step_name];

    const activeCaption =
      captions.find(
        (c) =>
          currentTime >= c.start_seconds && currentTime <= c.end_seconds + 0.2
      ) ?? null;

    const jumpToStep = (idx: number) => {
      const target = videoSteps[idx];
      if (!target) return;
      setActiveStepIdx(idx);

      if (target.step_name === "quick_check") {
        if (audioRef.current) audioRef.current.pause();
        setIsPlaying(false);
        setCheckpointPaused(true);
        return;
      }

      setCheckpointPaused(false);
      const t = target.start_seconds + 0.05;
      setCurrentTime(t);
      saveVideoPosition(questionId, t);

      if (audioRef.current) {
        audioRef.current.currentTime = t;
        audioRef.current.playbackRate = PLAYBACK_SPEEDS[speedIndex];
        void audioRef.current.play().catch(() => undefined);
      }
      setIsPlaying(true);
    };

    const togglePlay = () => {
      if (checkpointPaused) return;
      if (isPlaying) {
        if (audioRef.current) {
          audioRef.current.pause();
          saveVideoPosition(questionId, audioRef.current.currentTime);
        } else {
          saveVideoPosition(questionId, currentTime);
        }
        setIsPlaying(false);
        return;
      }

      const startAt =
        currentTime >= totalStepDuration - 0.3
          ? 0
          : resumedFrom && currentTime === 0 && resumedFrom < totalStepDuration - 1
            ? resumedFrom
            : currentTime;

      setResumedFrom(null);
      setCurrentTime(startAt);
      if (audioRef.current) {
        audioRef.current.currentTime = startAt;
        audioRef.current.playbackRate = PLAYBACK_SPEEDS[speedIndex];
        void audioRef.current.play().catch(() => undefined);
      }
      setIsPlaying(true);
    };

    const replayCurrentStep = () => {
      jumpToStep(activeStepIdx);
    };

    const cycleSpeed = () => {
      const next = (speedIndex + 1) % PLAYBACK_SPEEDS.length;
      setSpeedIndex(next);
      if (audioRef.current) {
        audioRef.current.playbackRate = PLAYBACK_SPEEDS[next];
      }
    };

    const handleCheckpointAnswer = (idx: number) => {
      if (!checkpoint) return;
      setSelectedOption(idx);
      if (idx === checkpoint.correct_option) {
        setCheckpointSolved(true);
        const { progress, newlyAwarded } = completeCheckpoint(questionId, 15);
        setCheckpointXpMessage(
          newlyAwarded ? "+15 XP earned!" : "Correct!"
        );
        onProgressChange?.(progress);
      }
    };

    const continueAfterCheckpoint = () => {
      const recapIdx = videoSteps.findIndex((s) => s.step_name === "recap");
      if (recapIdx !== -1) {
        jumpToStep(recapIdx);
      } else {
        setCheckpointPaused(false);
      }
    };

    const captionText =
      activeCaption?.text || currentStep.caption || currentStep.on_screen_text;

    return (
      <section
        ref={containerRef}
        aria-label="Interactive topic video player"
        className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-lg"
      >
        {resolvedAudio && (
          <audio
            ref={audioRef}
            src={resolvedAudio}
            preload="metadata"
            onLoadedMetadata={() => {
              if (
                audioRef.current &&
                Number.isFinite(audioRef.current.duration) &&
                audioRef.current.duration > 0
              ) {
                setDuration(audioRef.current.duration);
              }
            }}
            onTimeUpdate={() => {
              if (!audioRef.current) return;
              const t = audioRef.current.currentTime;
              setCurrentTime(t);
              if (Math.floor(t) % 3 === 0) {
                saveVideoPosition(questionId, t);
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              saveVideoPosition(questionId, 0);
            }}
          />
        )}

        {/* Top bar inside player: title + language toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/90 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">
              {videoTitle || "Interactive Step Explainer"}
            </p>
            <p className="text-[11px] text-slate-400">
              7-step visual · Aarav
            </p>
          </div>
          <LanguageToggle compact />
        </div>

        {/* Animated visual stage */}
        <div
          className={`relative flex min-h-[230px] flex-col justify-between bg-gradient-to-br p-5 transition-colors duration-500 ${style.gradient}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${style.badge}`}
            >
              <span>
                Step {activeStepIdx + 1}/{videoSteps.length}
              </span>
              <span>·</span>
              <span>{currentStep.label || currentStep.step_name}</span>
            </span>

            <span className="font-mono text-xs text-slate-300">
              {formatTime(currentTime)} /{" "}
              {formatTime(duration || totalStepDuration)}
            </span>
          </div>

          {/* Center stage: either Quick Check quiz OR clean animated step card */}
          {checkpointPaused && checkpoint && checkpoint.options.length > 0 ? (
            <div className="my-3 rounded-2xl border border-violet-500/40 bg-slate-950/90 p-4 shadow-xl">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">
                Quick Check · Paused
              </p>
              <p className="mt-1 text-sm font-bold text-white">
                {checkpoint.question}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {checkpoint.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === checkpoint.correct_option;
                  let btnStyle =
                    "border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400";
                  if (isPicked && isCorrect) {
                    btnStyle =
                      "border-emerald-400 bg-emerald-500/20 text-emerald-200";
                  } else if (isPicked && !isCorrect) {
                    btnStyle = "border-rose-400 bg-rose-500/20 text-rose-200";
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCheckpointAnswer(idx)}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="mt-3 rounded-xl bg-slate-900 p-2.5 text-xs text-slate-200">
                  <p className="font-bold text-emerald-300">
                    {selectedOption === checkpoint.correct_option
                      ? checkpointXpMessage || "Correct!"
                      : "Not quite — try again or see why:"}
                  </p>
                  <p className="mt-0.5 text-slate-300">
                    {checkpoint.explanation}
                  </p>
                  {checkpointSolved && (
                    <button
                      type="button"
                      onClick={continueAfterCheckpoint}
                      className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      Continue to Recap →
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              key={`${language}-${currentStep.step_name}`}
              className="my-5 flex flex-col items-center text-center transition-all duration-300"
            >
              <div
                className={`mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${style.iconBg} shadow-inner`}
              >
                <StepIcon step={currentStep.step_name} />
              </div>
              <p className="max-w-md text-xl font-extrabold leading-snug text-white sm:text-2xl">
                {currentStep.on_screen_text}
              </p>
            </div>
          )}

          {/* Live Captions (always on by default) */}
          {captionsOn && !checkpointPaused && (
            <div className="mx-auto max-w-lg rounded-xl bg-black/70 px-3.5 py-2 text-center text-xs leading-relaxed text-slate-100 backdrop-blur-sm">
              {renderHighlightedCaption(
                captionText,
                activeCaption?.highlight_terms
              )}
            </div>
          )}
        </div>

        {/* Clickable 7-step chapter progress bar */}
        <div className="border-t border-slate-800 bg-slate-900/90 px-3 pt-2.5 pb-1">
          <div className="grid grid-cols-7 gap-1">
            {videoSteps.map((step, idx) => {
              const isActive = idx === activeStepIdx;
              const isPast = idx < activeStepIdx;
              return (
                <button
                  key={step.step_name}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  title={step.label || step.step_name}
                  className="group flex flex-col items-center gap-1 py-1 text-left"
                >
                  <span
                    className={`h-1.5 w-full rounded-full transition ${
                      isActive
                        ? "bg-indigo-400"
                        : isPast
                          ? "bg-emerald-400/80"
                          : "bg-slate-700 group-hover:bg-slate-600"
                    }`}
                  />
                  <span
                    className={`hidden truncate text-[10px] font-semibold sm:block ${
                      isActive ? "text-indigo-300" : "text-slate-400"
                    }`}
                  >
                    {idx + 1}. {step.label || step.step_name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={checkpointPaused}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-indigo-500 px-3 text-xs font-bold text-white transition hover:bg-indigo-400 disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={replayCurrentStep}
              aria-label="Replay current step"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-xs font-semibold text-slate-200 hover:border-slate-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Replay step</span>
            </button>

            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Playback speed"
              className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-xs font-bold text-slate-200 hover:border-slate-600"
            >
              {PLAYBACK_SPEEDS[speedIndex]}x
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {resumedFrom !== null && !isPlaying && currentTime === 0 && (
              <span className="text-[11px] text-cyan-300">
                Resume {formatTime(resumedFrom)}
              </span>
            )}

            <button
              type="button"
              onClick={() => setCaptionsOn((v) => !v)}
              aria-label="Toggle captions"
              className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition ${
                captionsOn
                  ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
            >
              <Captions className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-600"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Fallback classic MP4 player if developer supplied an MP4 without video_steps
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      setDuration(video.duration);
    }
    const saved = getVideoPosition(questionId);
    if (saved > 1 && saved < video.duration - 1) {
      video.currentTime = saved;
      setCurrentTime(saved);
    }
  };

  const toggleMp4Play = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
      saveVideoPosition(questionId, video.currentTime);
    }
  };

  return (
    <section
      ref={containerRef}
      aria-label={videoTitle || "Topic video player"}
      className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950"
    >
      <div className="relative aspect-video w-full bg-black">
        <video
          ref={videoRef}
          src={resolvedVideo}
          poster={videoThumbnail || undefined}
          playsInline
          preload="metadata"
          onClick={toggleMp4Play}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={() => {
            if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
          }}
          onEnded={() => {
            setIsPlaying(false);
            saveVideoPosition(questionId, 0);
          }}
          className="h-full w-full cursor-pointer object-contain"
        />
      </div>
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-2.5">
        <button
          type="button"
          onClick={toggleMp4Play}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-indigo-500 text-white"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <span className="font-mono text-xs text-slate-300">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-800 text-slate-200"
        >
          {isFullscreen ? (
            <Minimize className="h-4 w-4" />
          ) : (
            <Maximize className="h-4 w-4" />
          )}
        </button>
      </div>
    </section>
  );
}
