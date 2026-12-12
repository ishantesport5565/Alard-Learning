"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { resolveMediaUrl } from "@/lib/localize";
import type { LanguageCode, SentenceTiming } from "@/types/question";

interface ListenExplanationButtonProps {
  text: string;
  audioFile?: string;
  sentenceTimings?: SentenceTiming[];
  language: LanguageCode;
  voiceLabel?: string;
  preserveNewlines?: boolean;
}

const SPEEDS = [0.75, 1, 1.25] as const;

export function splitIntoSentences(text: string): string[] {
  const parts = text.match(/[^.!?।\n]+[.!?।]*/g);
  if (!parts) return text.trim() ? [text.trim()] : [];
  return parts.map((s) => s.trim()).filter(Boolean);
}

export function ListenExplanationButton({
  text,
  audioFile,
  sentenceTimings,
  language,
  voiceLabel = "Aarav",
  preserveNewlines = false,
}: ListenExplanationButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(
    null
  );

  const sentences = useMemo(() => splitIntoSentences(text), [text]);
  const resolvedAudio = resolveMediaUrl(audioFile);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setActiveSentenceIndex(null);
  };

  useEffect(() => {
    stopPlayback();
    return () => stopPlayback();
  }, [language, text, resolvedAudio]);

  const speakWithBrowserFallback = (speed: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    let idx = 0;

    const speakNext = () => {
      if (idx >= sentences.length) {
        setIsPlaying(false);
        setActiveSentenceIndex(null);
        return;
      }
      setActiveSentenceIndex(idx);
      const utter = new SpeechSynthesisUtterance(sentences[idx]);
      utter.lang = language === "en" ? "en-IN" : "hi-IN";
      utter.rate = speed;
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        setIsPlaying(false);
        setActiveSentenceIndex(null);
      };
      window.speechSynthesis.speak(utter);
    };

    setIsPlaying(true);
    speakNext();
  };

  const handleToggle = () => {
    const speed = SPEEDS[speedIndex];
    if (isPlaying) {
      stopPlayback();
      return;
    }

    if (resolvedAudio && audioRef.current) {
      const audio = audioRef.current;
      audio.playbackRate = speed;
      if (audio.readyState > 0 && audio.currentTime > 0) {
        audio.currentTime = 0;
      }
      void audio.play().catch((err: unknown) => {
        const name = err instanceof DOMException ? err.name : "";
        if (name !== "AbortError") {
          speakWithBrowserFallback(speed);
        }
      });
      setIsPlaying(true);
      setActiveSentenceIndex(0);
      return;
    }

    speakWithBrowserFallback(speed);
  };

  const cycleSpeed = () => {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[next];
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || sentences.length === 0) return;

    if (sentenceTimings && sentenceTimings.length > 0) {
      const t = audio.currentTime;
      const timingIdx = sentenceTimings.findIndex(
        (st) => t >= st.start_seconds && t <= st.end_seconds + 0.15
      );
      if (timingIdx !== -1) {
        const mapped = Math.min(
          sentences.length - 1,
          Math.floor((timingIdx / sentenceTimings.length) * sentences.length)
        );
        setActiveSentenceIndex(mapped);
        return;
      }
    }

    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const ratio = Math.min(0.999, audio.currentTime / audio.duration);
    setActiveSentenceIndex(Math.floor(ratio * sentences.length));
  };

  return (
    <div className="space-y-3">
      {resolvedAudio && (
        <audio
          ref={audioRef}
          src={resolvedAudio}
          preload="metadata"
          onTimeUpdate={handleTimeUpdate}
          onEnded={() => {
            setIsPlaying(false);
            setActiveSentenceIndex(null);
          }}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggle}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-xs font-bold transition ${
              isPlaying
                ? "bg-amber-500 text-slate-950"
                : "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40 hover:bg-indigo-500/30"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Pause {voiceLabel}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                <span>Listen ({voiceLabel})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label="Playback speed"
            className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-bold text-slate-200 hover:border-slate-500"
          >
            {SPEEDS[speedIndex]}x
          </button>
        </div>

        <span className="text-[11px] text-slate-400">
          {resolvedAudio ? "Studio voice ready" : "Device voice"}
        </span>
      </div>

      <div
        className={`text-sm leading-relaxed text-slate-200 ${
          preserveNewlines ? "whitespace-pre-wrap" : ""
        }`}
      >
        {sentences.map((sentence, idx) => {
          const highlighted = isPlaying && activeSentenceIndex === idx;
          return (
            <span
              key={idx}
              className={`transition-colors duration-200 ${
                highlighted
                  ? "rounded bg-indigo-500/30 px-1 py-0.5 text-white ring-1 ring-indigo-400/50"
                  : ""
              }`}
            >
              {sentence}
              {preserveNewlines ? "\n" : " "}
            </span>
          );
        })}
      </div>
    </div>
  );
}
