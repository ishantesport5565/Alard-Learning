"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { LANGUAGE_SHORT_LABELS } from "@/lib/localize";
import { loadProgress, setLanguageMode } from "@/lib/storage";
import type { LanguageCode } from "@/types/question";

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => undefined,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("en");

  useEffect(() => {
    setLanguageState(loadProgress().languageMode);
  }, []);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    setLanguageMode(lang);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();
  const options: LanguageCode[] = ["en", "hi", "hinglish"];

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center rounded-xl border border-slate-700/80 bg-slate-900/90 p-0.5"
    >
      {options.map((code) => {
        const active = language === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            aria-pressed={active}
            className={`min-h-[34px] rounded-lg px-2.5 text-xs font-bold transition ${
              compact ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-xs"
            } ${
              active
                ? "bg-indigo-500 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            {LANGUAGE_SHORT_LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
