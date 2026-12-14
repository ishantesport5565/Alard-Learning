"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Captions,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { SketchCanvas } from "@/components/video/SketchCanvas";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { resolveMediaUrl } from "@/lib/localize";
import { useSettings, VoiceGenderToggle } from "@/lib/settings";
import {
  completeCheckpoint,
  getVideoPosition,
  saveVideoPosition,
} from "@/lib/storage";
import { useAudioManager } from "@/lib/tts/audioManager";
import {
  getVoiceProfile,
  prepareSpeechText,
  type WordBoundary,
} from "@/lib/tts/voiceConfig";
import {
  alignStoryboardWithBoundaries,
  buildStoryboard,
  type SketchHotspot,
  type StoryboardPlan,
} from "@/lib/video/storyboard";
import type {
  CaptionLine,
  QuestionItem,
  StudentProgress,
  VideoCheckpoint,
  VideoStep,
} from "@/types/question";

interface TopicVideoPlayerProps {
  question?: QuestionItem;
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

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function renderWordSyncedCaption(
  text: string,
  wordBoundaries: WordBoundary[],
  elapsedMs: number,
  sceneStartMs: number,
  sceneEndMs: number,
  highlightTerms: string[]
) {
  const tokens = text.split(/(\s+)/);
  if (tokens.length === 0) return text;

  const sceneWords = tokens.filter((t) => t.trim().length > 0);
  if (sceneWords.length === 0) return text;

  // Locate active word inside current scene using exact TTS word boundaries when available
  let activeWordIdx = -1;
  const sceneBounds = wordBoundaries.filter(
    (wb) => wb.offsetMs >= sceneStartMs - 120 && wb.offsetMs <= sceneEndMs + 120
  );

  if (sceneBounds.length > 0) {
    const matchIdx = sceneBounds.findIndex(
      (wb) =>
        elapsedMs >= wb.offsetMs - 40 &&
        elapsedMs <= wb.offsetMs + wb.durationMs + 160
    );
    if (matchIdx !== -1) {
      activeWordIdx = Math.min(
        sceneWords.length - 1,
        Math.floor((matchIdx / sceneBounds.length) * sceneWords.length)
      );
    }
  } else if (elapsedMs > sceneStartMs && sceneEndMs > sceneStartMs) {
    const ratio = Math.min(
      0.999,
      Math.max(0, (elapsedMs - sceneStartMs) / (sceneEndMs - sceneStartMs))
    );
    activeWordIdx = Math.floor(ratio * sceneWords.length);
  }

  let wordCounter = -1;
  return tokens.map((tok, idx) => {
    if (!tok.trim()) {
      return <span key={idx}>{tok}</span>;
    }
    wordCounter += 1;
    const isSpoken = wordCounter === activeWordIdx;
    const cleaned = tok.replace(/[.,!?।:;()"']/g, "").toLowerCase();
    const isKeyTerm = highlightTerms.some((term) =>
      term.toLowerCase().split(/\s+/).includes(cleaned)
    );

    if (isSpoken) {
      return (
        <span
          key={idx}
          className="rounded bg-plot px-1 py-0.5 font-extrabold text-white shadow-xs transition-colors"
        >
          {tok}
        </span>
      );
    }
    if (isKeyTerm) {
      return (
        <span key={idx} className="font-bold text-amber-300">
          {tok}
        </span>
      );
    }
    return <span key={idx}>{tok}</span>;
  });
}

export function TopicVideoPlayer({
  question,
  questionId,
  videoFile,
  videoTitle,
  videoDurationSeconds = 0,
  videoThumbnail,
  onProgressChange,
}: TopicVideoPlayerProps) {
  const { language } = useLanguage();
  const { settings } = useSettings();
  const { claimPlayback, releasePlayback, synthesizeTts } = useAudioManager();
  const ownerId = `video-player-${questionId}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const rafRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);

  // Synced neural audio & boundaries state
  const [audioSrc, setAudioSrc] = useState<string>("");
  const [wordBoundaries, setWordBoundaries] = useState<WordBoundary[]>([]);
  const [usingFallbackTimer, setUsingFallbackTimer] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<SketchHotspot | null>(null);

  // Checkpoint quiz overlay
  const [checkpointPaused, setCheckpointPaused] = useState(false);
  const [checkpointSolved, setCheckpointSolved] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkpointXpMessage, setCheckpointXpMessage] = useState<string | null>(
    null
  );

  const voiceProfile = useMemo(
    () => getVoiceProfile(language, settings.voiceGender),
    [language, settings.voiceGender]
  );

  // Build Storyboard dynamically for any topic in the bank
  const basePlan = useMemo<StoryboardPlan | null>(() => {
    if (!question) return null;
    return buildStoryboard(question, language);
  }, [question, language]);

  const [alignedPlan, setAlignedPlan] = useState<StoryboardPlan | null>(
    basePlan
  );

  useEffect(() => {
    setAlignedPlan(basePlan);
  }, [basePlan]);

  const resolvedMp4 = resolveMediaUrl(videoFile);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    setUsingFallbackTimer(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    releasePlayback(ownerId);
  }, [ownerId, releasePlayback]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  // Load saved resume position
  useEffect(() => {
    const saved = getVideoPosition(questionId);
    if (saved > 1) {
      setResumedFrom(saved);
    }
  }, [questionId]);

  // Reset cleanly whenever topic, language, or voice gender changes
  useEffect(() => {
    stopPlayback();
    setAudioSrc("");
    setWordBoundaries([]);
    setElapsedMs(0);
    setCheckpointPaused(false);
    setActiveHotspot(null);
    return () => stopPlayback();
  }, [questionId, language, settings.voiceGender, stopPlayback]);

  // Smooth 60fps animation frame loop while playing (never static!)
  useEffect(() => {
    if (!isPlaying || checkpointPaused || !alignedPlan) return;

    let lastTick = performance.now();
    const speed = PLAYBACK_SPEEDS[speedIndex];
    const totalMs = alignedPlan.estimatedDurationMs;

    const tick = (now: number) => {
      const dt = now - lastTick;
      lastTick = now;

      if (audioRef.current && audioSrc && !usingFallbackTimer) {
        const audioMs = audioRef.current.currentTime * 1000;
        setElapsedMs(audioMs);
      } else {
        setElapsedMs((prev) => {
          const next = prev + dt * speed;
          if (next >= totalMs) {
            stopPlayback();
            saveVideoPosition(questionId, 0);
            return totalMs;
          }
          return next;
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    isPlaying,
    checkpointPaused,
    alignedPlan,
    audioSrc,
    usingFallbackTimer,
    speedIndex,
    questionId,
    stopPlayback,
  ]);

  // Trigger inline checkpoint right before final Takeaway scene
  useEffect(() => {
    if (!alignedPlan || !isPlaying || checkpointSolved || checkpointPaused) {
      return;
    }
    const checkpoint = alignedPlan.checkpoint;
    const takeawayScene = alignedPlan.scenes[alignedPlan.scenes.length - 1];
    if (!checkpoint || !takeawayScene) return;

    if (elapsedMs >= takeawayScene.startMs - 150) {
      if (audioRef.current) audioRef.current.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
      setUsingFallbackTimer(false);
      setCheckpointPaused(true);
    }
  }, [alignedPlan, isPlaying, checkpointSolved, checkpointPaused, elapsedMs]);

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

  // Classic MP4 fallback if no structured QuestionItem was passed
  if (!alignedPlan && resolvedMp4) {
    return (
      <section
        ref={containerRef}
        aria-label={videoTitle || "Topic video player"}
        className="overflow-hidden rounded-2xl border border-line bg-card"
      >
        <div className="relative aspect-video w-full bg-black">
          <video
            ref={videoRef}
            src={resolvedMp4}
            poster={videoThumbnail || undefined}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
          />
        </div>
      </section>
    );
  }

  if (!alignedPlan) {
    return null;
  }

  const totalMs = Math.max(1000, alignedPlan.estimatedDurationMs);
  const currentSceneIdx = Math.max(
    0,
    alignedPlan.scenes.findIndex(
      (s, idx) =>
        (elapsedMs >= s.startMs && elapsedMs < s.endMs) ||
        (idx === alignedPlan.scenes.length - 1 && elapsedMs >= s.startMs)
    )
  );
  const currentScene =
    alignedPlan.scenes[currentSceneIdx] ?? alignedPlan.scenes[0];
  const sceneSpan = Math.max(400, currentScene.endMs - currentScene.startMs);
  const sceneProgress = Math.max(
    0,
    Math.min(1, (elapsedMs - currentScene.startMs) / sceneSpan)
  );

  const startPlaybackFromMs = async (targetMs: number) => {
    if (!basePlan) return;
    claimPlayback(ownerId, stopPlayback);
    setCheckpointPaused(false);
    setActiveHotspot(null);

    let url = audioSrc;
    let planToUse = alignedPlan;

    if (!url) {
      setIsLoadingAudio(true);
      const track = await synthesizeTts({
        text: basePlan.fullNarrationScript,
        language,
        gender: settings.voiceGender,
      });
      setIsLoadingAudio(false);

      if (track) {
        url = track.audioUrl;
        setAudioSrc(track.audioUrl);
        setWordBoundaries(track.wordBoundaries);
        planToUse = alignStoryboardWithBoundaries(
          basePlan,
          track.sentenceBoundaries,
          track.wordBoundaries,
          track.durationMs
        );
        setAlignedPlan(planToUse);
      }
    }

    const speed = PLAYBACK_SPEEDS[speedIndex];
    const safeStartMs = Math.min(
      targetMs,
      Math.max(0, planToUse.estimatedDurationMs - 300)
    );
    setElapsedMs(safeStartMs);

    if (url && audioRef.current) {
      setUsingFallbackTimer(false);
      const audio = audioRef.current;
      if (audio.src !== url) {
        audio.src = url;
      }
      const applyStartAndPlay = () => {
        audio.currentTime = safeStartMs / 1000;
        audio.playbackRate = speed;
        void audio.play().catch(() => {
          setUsingFallbackTimer(true);
        });
      };
      if (audio.readyState >= 1) {
        applyStartAndPlay();
      } else {
        audio.onloadedmetadata = () => applyStartAndPlay();
      }
      setIsPlaying(true);
      return;
    }

    // Offline / fallback mode: animate Sketch Storyboard + browser voice
    setUsingFallbackTimer(true);
    setIsPlaying(true);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const remainingText = planToUse.scenes
        .filter((s) => s.endMs > safeStartMs)
        .map((s) => prepareSpeechText(s.spokenText, language))
        .join(" ");
      if (remainingText) {
        const utter = new SpeechSynthesisUtterance(remainingText);
        utter.lang = voiceProfile.langTag;
        utter.rate = speed;
        window.speechSynthesis.speak(utter);
      }
    }
  };

  const togglePlay = () => {
    if (checkpointPaused || isLoadingAudio) return;
    if (isPlaying) {
      saveVideoPosition(questionId, elapsedMs / 1000);
      stopPlayback();
      return;
    }

    const startMs =
      elapsedMs >= totalMs - 400
        ? 0
        : resumedFrom && elapsedMs === 0 && resumedFrom * 1000 < totalMs - 1000
          ? resumedFrom * 1000
          : elapsedMs;
    setResumedFrom(null);
    void startPlaybackFromMs(startMs);
  };

  const jumpToScene = (idx: number) => {
    const target = alignedPlan.scenes[idx];
    if (!target) return;
    setActiveHotspot(null);
    void startPlaybackFromMs(target.startMs + 40);
  };

  const replayCurrentScene = () => {
    jumpToScene(currentSceneIdx);
  };

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % PLAYBACK_SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = PLAYBACK_SPEEDS[next];
    }
  };

  const handleSelectHotspot = (hotspot: SketchHotspot | null) => {
    setActiveHotspot(hotspot);
    // Pause gently while inspecting definition so student doesn't miss audio
    if (hotspot && isPlaying) {
      stopPlayback();
    }
  };

  const handleCheckpointAnswer = (idx: number) => {
    if (!alignedPlan.checkpoint) return;
    setSelectedOption(idx);
    if (idx === alignedPlan.checkpoint.correct_option) {
      setCheckpointSolved(true);
      const { progress, newlyAwarded } = completeCheckpoint(questionId, 15);
      setCheckpointXpMessage(newlyAwarded ? "+15 XP earned!" : "Correct!");
      onProgressChange?.(progress);
    }
  };

  const continueAfterCheckpoint = () => {
    const lastIdx = alignedPlan.scenes.length - 1;
    setCheckpointPaused(false);
    void startPlaybackFromMs(alignedPlan.scenes[lastIdx]?.startMs ?? 0);
  };

  return (
    <section
      ref={containerRef}
      aria-label="Interactive sketch-story video player"
      className="overflow-hidden rounded-2xl border border-line bg-card shadow-lg"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={() => {
          if (!audioRef.current || usingFallbackTimer) return;
          const ms = audioRef.current.currentTime * 1000;
          setElapsedMs(ms);
          if (Math.floor(ms / 1000) % 3 === 0) {
            saveVideoPosition(questionId, ms / 1000);
          }
        }}
        onEnded={() => {
          stopPlayback();
          setElapsedMs(totalMs);
          saveVideoPosition(questionId, 0);
        }}
        className="hidden"
      />

      {/* Top Bar: Title + Voice Gender + Language */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-well/60 px-3.5 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-ink">
            {alignedPlan.title}
          </p>
          <p className="text-[11px] text-mid">
            Story Sketch · {voiceProfile.tutorRoleLabel} ({voiceProfile.displayName})
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <VoiceGenderToggle compact />
          <LanguageToggle compact />
        </div>
      </div>

      {/* Main Whiteboard Sketch Stage or Inline Quick Check */}
      <div className="space-y-2.5 p-3">
        <div className="flex items-center justify-between text-[11px] text-mid">
          <span className="font-semibold">
            Scene {currentSceneIdx + 1}/{alignedPlan.scenes.length}
          </span>
          <span className="font-mono">
            {formatTime(elapsedMs / 1000)} /{" "}
            {formatTime((totalMs || videoDurationSeconds * 1000) / 1000)}
          </span>
        </div>

        {checkpointPaused &&
        alignedPlan.checkpoint &&
        alignedPlan.checkpoint.options.length > 0 ? (
          <div className="rounded-xl border border-plot/40 bg-paper p-4 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-wider text-plot">
              Quick Story Checkpoint · +15 XP
            </p>
            <p className="mt-1 text-sm font-bold text-ink">
              {alignedPlan.checkpoint.question}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {alignedPlan.checkpoint.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === alignedPlan.checkpoint?.correct_option;
                let cls =
                  "border-line bg-card text-ink hover:border-plot/60";
                if (isPicked && isCorrect) {
                  cls = "border-positive bg-positive-soft text-positive";
                } else if (isPicked && !isCorrect) {
                  cls = "border-rose-400 bg-rose-500/15 text-rose-300";
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCheckpointAnswer(idx)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOption !== null && (
              <div className="mt-3 rounded-xl border border-line bg-well p-3 text-xs text-ink">
                <p className="font-bold text-positive">
                  {selectedOption === alignedPlan.checkpoint.correct_option
                    ? checkpointXpMessage || "Correct!"
                    : "Check the explanation:"}
                </p>
                <p className="mt-0.5 text-mid">
                  {alignedPlan.checkpoint.explanation}
                </p>
                {checkpointSolved && (
                  <button
                    type="button"
                    onClick={continueAfterCheckpoint}
                    className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-positive px-3 py-1.5 text-xs font-bold text-slate-950"
                  >
                    Continue to Takeaway →
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <SketchCanvas
            scene={currentScene}
            archetype={alignedPlan.archetype}
            sceneProgress={sceneProgress}
            elapsedMs={elapsedMs}
            isPlaying={isPlaying}
            activeHotspot={activeHotspot}
            onSelectHotspot={handleSelectHotspot}
          />
        )}

        {/* Word-Boundary Synced Live Captions */}
        {captionsOn && !checkpointPaused && (
          <div className="rounded-xl border border-line bg-well/80 px-3.5 py-2.5 text-center text-xs leading-relaxed text-ink">
            {renderWordSyncedCaption(
              currentScene.spokenText,
              wordBoundaries,
              elapsedMs,
              currentScene.startMs,
              currentScene.endMs,
              currentScene.highlightTerms
            )}
          </div>
        )}
      </div>

      {/* 5-Scene Interactive Story Timeline */}
      <div className="border-t border-line bg-well/40 px-3 pt-2 pb-1">
        <div className="grid grid-cols-5 gap-1.5">
          {alignedPlan.scenes.map((sc, idx) => {
            const isActive = idx === currentSceneIdx;
            const isPast = idx < currentSceneIdx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                title={sc.stageLabel}
                className="group flex flex-col items-start gap-1 py-1 text-left"
              >
                <span
                  className={`h-1.5 w-full rounded-full transition ${
                    isActive
                      ? "bg-plot"
                      : isPast
                        ? "bg-positive"
                        : "bg-line group-hover:bg-mid/50"
                  }`}
                />
                <span
                  className={`hidden w-full truncate text-[10px] font-semibold sm:block ${
                    isActive ? "text-plot" : "text-mid"
                  }`}
                >
                  {sc.stageLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-well/70 px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            disabled={checkpointPaused || isLoadingAudio}
            aria-label={isPlaying ? "Pause sketch story" : "Play sketch story"}
            className="inline-flex min-h-[42px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-plot px-3.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {isLoadingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>
              {isLoadingAudio
                ? "Loading voice..."
                : isPlaying
                  ? "Pause"
                  : "Play Story"}
            </span>
          </button>

          <button
            type="button"
            onClick={replayCurrentScene}
            aria-label="Replay current scene"
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-line bg-card px-2.5 text-xs font-semibold text-ink hover:border-plot/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Replay scene</span>
          </button>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label="Playback speed"
            className="min-h-[42px] rounded-xl border border-line bg-card px-2.5 text-xs font-bold text-ink hover:border-plot/50"
          >
            {PLAYBACK_SPEEDS[speedIndex]}x
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {resumedFrom !== null && !isPlaying && elapsedMs === 0 && (
            <span className="text-[11px] font-semibold text-plot">
              Resume {formatTime(resumedFrom)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setCaptionsOn((v) => !v)}
            aria-label="Toggle captions"
            className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border px-2.5 text-xs font-bold transition ${
              captionsOn
                ? "border-plot/50 bg-plot/15 text-plot"
                : "border-line bg-card text-mid"
            }`}
          >
            <Captions className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-line bg-card text-ink hover:border-plot/50"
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
