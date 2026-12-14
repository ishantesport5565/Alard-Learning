"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Loader2, Pause, Play, Volume2 } from "lucide-react";
import { resolveMediaUrl } from "@/lib/localize";
import { useSettings } from "@/lib/settings";
import { useAudioManager } from "@/lib/tts/audioManager";
import {
  getVoiceProfile,
  prepareSpeechText,
  type SentenceBoundary,
} from "@/lib/tts/voiceConfig";
import type { LanguageCode, SentenceTiming } from "@/types/question";

interface ListenExplanationButtonProps {
  text: string;
  spokenText?: string;
  audioFile?: string;
  sentenceTimings?: SentenceTiming[];
  language: LanguageCode;
  voiceLabel?: string;
  preserveNewlines?: boolean;
  compact?: boolean;
  hideTextBody?: boolean;
}

const SPEEDS = [0.75, 1, 1.25] as const;

export function splitIntoSentences(text: string): string[] {
  const parts = text.match(/[^.!?।\n]+[.!?।]*/g);
  if (!parts) return text.trim() ? [text.trim()] : [];
  return parts.map((s) => s.trim()).filter(Boolean);
}

export function ListenExplanationButton({
  text,
  spokenText,
  audioFile,
  sentenceTimings,
  language,
  voiceLabel,
  preserveNewlines = false,
  compact = false,
  hideTextBody = false,
}: ListenExplanationButtonProps) {
  const ownerId = useId();
  const { settings } = useSettings();
  const { claimPlayback, releasePlayback, synthesizeTts } = useAudioManager();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(
    null
  );
  const [dynamicSrc, setDynamicSrc] = useState<string>("");
  const [dynamicBounds, setDynamicBounds] = useState<SentenceBoundary[]>([]);
  const [statusLabel, setStatusLabel] = useState<string>("");

  const profile = useMemo(
    () => getVoiceProfile(language, settings.voiceGender),
    [language, settings.voiceGender]
  );
  const displayVoice = voiceLabel || profile.tutorRoleLabel;
  const sentences = useMemo(() => splitIntoSentences(text), [text]);
  const fallbackStaticAudio = resolveMediaUrl(audioFile);

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setActiveSentenceIndex(null);
    releasePlayback(ownerId);
  }, [ownerId, releasePlayback]);

  useEffect(() => {
    stopPlayback();
    setDynamicSrc("");
    setDynamicBounds([]);
    setStatusLabel("");
    return () => stopPlayback();
  }, [language, settings.voiceGender, text, spokenText, stopPlayback]);

  const speakWithBrowserFallback = useCallback(
    (speed: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        stopPlayback();
        return;
      }
      window.speechSynthesis.cancel();
      let idx = 0;

      const speakNext = () => {
        if (idx >= sentences.length) {
          stopPlayback();
          return;
        }
        setActiveSentenceIndex(idx);
        const utter = new SpeechSynthesisUtterance(
          prepareSpeechText(sentences[idx], language)
        );
        utter.lang = profile.langTag;
        utter.rate = speed;
        utter.onend = () => {
          idx += 1;
          speakNext();
        };
        utter.onerror = () => stopPlayback();
        window.speechSynthesis.speak(utter);
      };

      setStatusLabel("Device voice");
      setIsPlaying(true);
      speakNext();
    },
    [sentences, language, profile.langTag, stopPlayback]
  );

  const playUrl = (url: string, speed: number, fallbackAllowed: boolean) => {
    const audio = audioRef.current;
    if (!audio) {
      if (fallbackAllowed) speakWithBrowserFallback(speed);
      return;
    }
    if (audio.src !== url) {
      audio.src = url;
    }
    const startPlay = () => {
      audio.playbackRate = speed;
      if (audio.readyState > 0 && audio.currentTime > 0) {
        audio.currentTime = 0;
      }
      void audio.play().catch((err: unknown) => {
        const name = err instanceof DOMException ? err.name : "";
        if (name !== "AbortError") {
          if (fallbackAllowed) {
            speakWithBrowserFallback(speed);
          } else {
            stopPlayback();
          }
        }
      });
    };

    if (audio.readyState >= 1) {
      startPlay();
    } else {
      audio.onloadedmetadata = () => startPlay();
    }
    setIsPlaying(true);
    setActiveSentenceIndex(0);
  };

  const handleToggle = async () => {
    if (isLoading) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const speed = SPEEDS[speedIndex];
    claimPlayback(ownerId, stopPlayback);

    if (dynamicSrc) {
      playUrl(dynamicSrc, speed, true);
      return;
    }

    setIsLoading(true);
    const track = await synthesizeTts({
      text: (spokenText || text).trim(),
      language,
      gender: settings.voiceGender,
    });
    setIsLoading(false);

    if (track) {
      setDynamicSrc(track.audioUrl);
      setDynamicBounds(track.sentenceBoundaries);
      setStatusLabel(track.voiceLabel);
      playUrl(track.audioUrl, speed, true);
      return;
    }

    if (fallbackStaticAudio) {
      setStatusLabel("Offline audio");
      playUrl(fallbackStaticAudio, speed, true);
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

    const currentMs = audio.currentTime * 1000;
    if (dynamicBounds.length > 0) {
      const boundIdx = dynamicBounds.findIndex(
        (b) => currentMs >= b.offsetMs - 50 && currentMs <= b.offsetMs + b.durationMs + 200
      );
      if (boundIdx !== -1) {
        const mapped = Math.min(
          sentences.length - 1,
          Math.floor((boundIdx / dynamicBounds.length) * sentences.length)
        );
        setActiveSentenceIndex(mapped);
        return;
      }
    }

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
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onEnded={stopPlayback}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleToggle()}
            disabled={isLoading}
            className={`inline-flex items-center gap-1.5 rounded-xl font-bold transition ${
              compact ? "min-h-[34px] px-2.5 text-[11px]" : "min-h-[40px] px-3.5 text-xs"
            } ${
              isPlaying
                ? "bg-amber text-slate-950"
                : "bg-plot/15 text-plot ring-1 ring-plot/40 hover:bg-plot/25"
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading...</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>
                  {compact ? `Listen (${profile.displayName})` : `Listen (${displayVoice})`}
                </span>
              </>
            )}
          </button>

          {!compact && (
            <button
              type="button"
              onClick={cycleSpeed}
              aria-label="Playback speed"
              className="min-h-[40px] rounded-xl border border-line bg-well px-3 text-xs font-bold text-ink hover:border-plot/50"
            >
              {SPEEDS[speedIndex]}x
            </button>
          )}
        </div>

        {!compact && (
          <span className="text-[11px] text-mid">
            {statusLabel || profile.displayName}
          </span>
        )}
      </div>

      {!hideTextBody && (
        <div
          className={`text-sm leading-relaxed text-ink ${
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
                    ? "rounded bg-plot/25 px-1 py-0.5 text-ink ring-1 ring-plot/50"
                    : ""
                }`}
              >
                {sentence}
                {preserveNewlines ? "\n" : " "}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
