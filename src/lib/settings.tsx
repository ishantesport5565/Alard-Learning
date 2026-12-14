"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

export interface AppSettings {
  theme: ThemeMode;
  characterReactions: boolean;
  soundEffects: boolean;
}

const SETTINGS_KEY = "alard_learning_settings_v1";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  characterReactions: true,
  soundEffects: false,
};

interface SettingsContextValue {
  settings: AppSettings;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCharacterReactions: (enabled: boolean) => void;
  setSoundEffects: (enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  setTheme: () => undefined,
  toggleTheme: () => undefined,
  setCharacterReactions: () => undefined,
  setSoundEffects: () => undefined,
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

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setTheme,
        toggleTheme,
        setCharacterReactions,
        setSoundEffects,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  return useContext(SettingsContext);
}
