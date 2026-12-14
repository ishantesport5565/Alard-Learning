"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { VoiceGender } from "@/lib/tts/voiceConfig";

export type ThemeMode = "light" | "dark";

export interface AppSettings {
  theme: ThemeMode;
  characterReactions: boolean;
  soundEffects: boolean;
  voiceGender: VoiceGender;
}

const SETTINGS_KEY = "alard_learning_settings_v1";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  characterReactions: true,
  soundEffects: false,
  voiceGender: "male",
};

interface SettingsContextValue {
  settings: AppSettings;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCharacterReactions: (enabled: boolean) => void;
  setSoundEffects: (enabled: boolean) => void;
  setVoiceGender: (gender: VoiceGender) => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  setTheme: () => undefined,
  toggleTheme: () => undefined,
  setCharacterReactions: () => undefined,
  setSoundEffects: () => undefined,
  setVoiceGender: () => undefined,
});

function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        const next: AppSettings = {
          theme: parsed.theme === "light" ? "light" : "dark",
          characterReactions: parsed.characterReactions !== false,
          soundEffects: parsed.soundEffects === true,
          voiceGender: parsed.voiceGender === "female" ? "female" : "male",
        };
        setSettings(next);
        applyTheme(next.theme);
        return;
      }
    } catch {
      // Ignore storage errors
    }
    applyTheme(DEFAULT_SETTINGS.theme);
  }, []);

  const persist = useCallback((next: AppSettings) => {
    setSettings(next);
    applyTheme(next.theme);
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const setTheme = useCallback(
    (theme: ThemeMode) => persist({ ...settings, theme }),
    [settings, persist]
  );

  const toggleTheme = useCallback(
    () =>
      persist({
        ...settings,
        theme: settings.theme === "dark" ? "light" : "dark",
      }),
    [settings, persist]
  );

  const setCharacterReactions = useCallback(
    (characterReactions: boolean) =>
      persist({ ...settings, characterReactions }),
    [settings, persist]
  );

  const setSoundEffects = useCallback(
    (soundEffects: boolean) => persist({ ...settings, soundEffects }),
    [settings, persist]
  );

  const setVoiceGender = useCallback(
    (voiceGender: VoiceGender) => persist({ ...settings, voiceGender }),
    [settings, persist]
  );

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setTheme,
        toggleTheme,
        setCharacterReactions,
        setSoundEffects,
        setVoiceGender,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}

export function VoiceGenderToggle({ compact = false }: { compact?: boolean }) {
  const { settings, setVoiceGender } = useSettings();

  return (
    <div
      role="group"
      aria-label="Tutor voice selection"
      className="inline-flex items-center rounded-xl border border-line bg-well p-0.5"
    >
      {(["male", "female"] as const).map((gender) => {
        const active = settings.voiceGender === gender;
        const label =
          gender === "male"
            ? compact
              ? "M"
              : "Male"
            : compact
              ? "F"
              : "Female";
        return (
          <button
            key={gender}
            type="button"
            onClick={() => setVoiceGender(gender)}
            title={
              gender === "male"
                ? "Male voice (Brian Multilingual / Madhur)"
                : "Female voice (Neerja / Swara)"
            }
            aria-pressed={active}
            className={`min-h-[30px] rounded-lg px-2 text-[11px] font-bold transition ${
              active
                ? "bg-plot text-white shadow-sm"
                : "text-mid hover:text-ink"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
