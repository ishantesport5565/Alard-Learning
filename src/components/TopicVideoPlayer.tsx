"use client";

import { useEffect, useRef, useState } from "react";
import {
  Clock,
  Film,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { getVideoPosition, saveVideoPosition } from "@/lib/storage";

interface TopicVideoPlayerProps {
  questionId: string;
  videoFile?: string;
  videoTitle?: string;
  videoDurationSeconds?: number;
  videoThumbnail?: string;
}

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TopicVideoPlayer({
  questionId,
  videoFile,
  videoTitle,
  videoDurationSeconds = 0,
  videoThumbnail,
}: TopicVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(videoDurationSeconds);
  const [speedIndex, setSpeedIndex] = useState(1); // 1x default
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resumedFrom, setResumedFrom] = useState<number | null>(null);

  const hasVideo = Boolean(videoFile && videoFile.trim().length > 0);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!hasVideo) return;
    const saved = getVideoPosition(questionId);
    if (saved > 1) {
      setResumedFrom(saved);
    }
  }, [hasVideo, questionId]);

  if (!hasVideo) {
    return (
      <section
        aria-label="Topic video placeholder"
        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
      >
        <div className="flex items-center gap-3.5">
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
              You can read the simple explanation below right away.
            </p>
          </div>
        </div>
      </section>
    );
  }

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

  const togglePlayPause = () => {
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

  const handleReplay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setCurrentTime(0);
    setResumedFrom(null);
    saveVideoPosition(questionId, 0);
    void video.play();
    setIsPlaying(true);
  };

  const cycleSpeed = () => {
    const nextIndex = (speedIndex + 1) % PLAYBACK_SPEEDS.length;
    setSpeedIndex(nextIndex);
    if (videoRef.current) {
      videoRef.current.playbackRate = PLAYBACK_SPEEDS[nextIndex];
    }
  };

  const toggleFullscreen = async () => {
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    const container = containerRef.current;
    if (!container && !video) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (container?.requestFullscreen) {
        await container.requestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen denial on restricted mobile browsers
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
    setCurrentTime(nextTime);
    saveVideoPosition(questionId, nextTime);
  };

  const progressMax = duration > 0 ? duration : 1;

  return (
    <section
      ref={containerRef}
      aria-label="Topic video player"
      className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-100">
            {videoTitle || "Topic Video"}
          </p>
          {resumedFrom !== null && resumedFrom > 1 && (
            <p className="text-xs text-cyan-300">
              Resumed from {formatTime(resumedFrom)}
            </p>
          )}
        </div>
        <span className="ml-2 shrink-0 text-xs text-slate-400">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      <div className="relative bg-black">
        <video
          ref={videoRef}
          src={videoFile}
          poster={videoThumbnail || undefined}
          playsInline
          preload="metadata"
          onClick={togglePlayPause}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={() => {
            const video = videoRef.current;
            if (!video) return;
            setCurrentTime(video.currentTime);
            if (Math.floor(video.currentTime) % 3 === 0) {
              saveVideoPosition(questionId, video.currentTime);
            }
          }}
          onPause={() => {
            setIsPlaying(false);
            if (videoRef.current) {
              saveVideoPosition(questionId, videoRef.current.currentTime);
            }
          }}
          onPlay={() => setIsPlaying(true)}
          onEnded={() => {
            setIsPlaying(false);
            saveVideoPosition(questionId, 0);
          }}
          className="aspect-video w-full cursor-pointer object-contain"
        />
      </div>

      <div className="space-y-3 p-3">
        <input
          type="range"
          min={0}
          max={progressMax}
          step={0.5}
          value={Math.min(currentTime, progressMax)}
          onChange={handleSeek}
          aria-label="Seek video"
          className="h-2 w-full cursor-pointer accent-cyan-400"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayPause}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white active:scale-95"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay video"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-3 text-sm font-medium text-slate-200 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Change playback speed"
              className="inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-cyan-300 active:scale-95"
            >
              {PLAYBACK_SPEEDS[speedIndex]}x
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 px-3 text-slate-200 active:scale-95"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
