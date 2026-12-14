"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { LanguageCode } from "@/types/question";
import {
  getVoiceProfile,
  type SentenceBoundary,
  type VoiceGender,
  type WordBoundary,
} from "./voiceConfig";

export interface SynthesizedTtsTrack {
  audioUrl: string;
  voiceShortName: string;
  voiceLabel: string;
  wordBoundaries: WordBoundary[];
  sentenceBoundaries: SentenceBoundary[];
  durationMs: number;
  fromCache: boolean;
}

interface AudioManagerContextValue {
  activeOwnerId: string | null;
  claimPlayback: (ownerId: string, stopHandler: () => void) => void;
  releasePlayback: (ownerId: string) => void;
  stopAllAudio: () => void;
  synthesizeTts: (params: {
    text: string;
    language: LanguageCode;
    gender: VoiceGender;
    signal?: AbortSignal;
  }) => Promise<SynthesizedTtsTrack | null>;
}

const AudioManagerContext = createContext<AudioManagerContextValue>({
  activeOwnerId: null,
  claimPlayback: () => undefined,
  releasePlayback: () => undefined,
  stopAllAudio: () => undefined,
  synthesizeTts: async () => null,
});

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const byteChars = atob(base64);
  const bytes = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    bytes[i] = byteChars.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

/**
 * Coordinates single-channel audio playback and caches synthesized neural TTS
 * tracks + word boundaries across all app screens and the AI chatbot.
 */
export function AudioManagerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [activeOwnerId, setActiveOwnerId] = useState<string | null>(null);
  const activeStopRef = useRef<(() => void) | null>(null);
  const activeOwnerRef = useRef<string | null>(null);
  const cacheRef = useRef<Map<string, SynthesizedTtsTrack>>(new Map());
  const inflightRef = useRef<Map<string, Promise<SynthesizedTtsTrack | null>>>(
    new Map()
  );

  const stopAllAudio = useCallback(() => {
    if (activeStopRef.current) {
      try {
        activeStopRef.current();
      } catch {
        // Ignore stop errors from unmounted components
      }
      activeStopRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    activeOwnerRef.current = null;
    setActiveOwnerId(null);
  }, []);

  const claimPlayback = useCallback(
    (ownerId: string, stopHandler: () => void) => {
      if (activeOwnerRef.current && activeOwnerRef.current !== ownerId) {
        if (activeStopRef.current) {
          try {
            activeStopRef.current();
          } catch {
            // Ignore errors from previous owner
          }
        }
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
      }
      activeOwnerRef.current = ownerId;
      activeStopRef.current = stopHandler;
      setActiveOwnerId(ownerId);
    },
    []
  );

  const releasePlayback = useCallback((ownerId: string) => {
    if (activeOwnerRef.current === ownerId) {
      activeOwnerRef.current = null;
      activeStopRef.current = null;
      setActiveOwnerId(null);
    }
  }, []);

  // Stop active playback cleanly on page navigation (no audio bleed across routes)
  useEffect(() => {
    stopAllAudio();
  }, [pathname, stopAllAudio]);

  // Revoke object URLs on full unmount
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      for (const item of cache.values()) {
        if (item.audioUrl.startsWith("blob:")) {
          URL.revokeObjectURL(item.audioUrl);
        }
      }
      cache.clear();
    };
  }, []);

  const synthesizeTts = useCallback(
    async ({
      text,
      language,
      gender,
      signal,
    }: {
      text: string;
      language: LanguageCode;
      gender: VoiceGender;
      signal?: AbortSignal;
    }): Promise<SynthesizedTtsTrack | null> => {
      const cleaned = text.trim();
      if (!cleaned) return null;

      const profile = getVoiceProfile(language, gender);
      const cacheKey = `${profile.shortName}|${language}|${gender}|${cleaned}`;
      const existing = cacheRef.current.get(cacheKey);
      if (existing) {
        return { ...existing, fromCache: true };
      }

      const pending = inflightRef.current.get(cacheKey);
      if (pending) {
        return pending;
      }

      const task = (async (): Promise<SynthesizedTtsTrack | null> => {
        try {
          const res = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleaned,
              language,
              gender,
              withBoundaries: true,
            }),
            signal,
          });
          if (!res.ok) return null;

          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
            voiceShortName?: string;
            voiceLabel?: string;
            wordBoundaries?: WordBoundary[];
            sentenceBoundaries?: SentenceBoundary[];
            durationMs?: number;
            fallback?: string;
          };

          if (!data.audioBase64) return null;

          const audioUrl = base64ToBlobUrl(
            data.audioBase64,
            data.mimeType || "audio/mp3"
          );
          const track: SynthesizedTtsTrack = {
            audioUrl,
            voiceShortName: data.voiceShortName || profile.shortName,
            voiceLabel: data.voiceLabel || profile.displayName,
            wordBoundaries: data.wordBoundaries ?? [],
            sentenceBoundaries: data.sentenceBoundaries ?? [],
            durationMs: data.durationMs ?? 0,
            fromCache: false,
          };

          // Bound memory cache to 60 recent tracks
          if (cacheRef.current.size >= 60) {
            const oldestKey = cacheRef.current.keys().next().value;
            if (oldestKey) {
              const evicted = cacheRef.current.get(oldestKey);
              if (evicted?.audioUrl.startsWith("blob:")) {
                URL.revokeObjectURL(evicted.audioUrl);
              }
              cacheRef.current.delete(oldestKey);
            }
          }
          cacheRef.current.set(cacheKey, track);
          return track;
        } catch {
          return null;
        } finally {
          inflightRef.current.delete(cacheKey);
        }
      })();

      inflightRef.current.set(cacheKey, task);
      return task;
    },
    []
  );

  return (
    <AudioManagerContext.Provider
      value={{
        activeOwnerId,
        claimPlayback,
        releasePlayback,
        stopAllAudio,
        synthesizeTts,
      }}
    >
      {children}
    </AudioManagerContext.Provider>
  );
}

export function useAudioManager() {
  return useContext(AudioManagerContext);
}
