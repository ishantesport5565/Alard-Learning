"use client";

import { useState } from "react";
import { Moon, Settings, Sparkles, Sun, UserCheck, Volume2, VolumeX, X } from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { useSettings, VoiceGenderToggle } from "@/lib/settings";

export function SettingsButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { language } = useLanguage();
  const { settings, setTheme, setCharacterReactions, setSoundEffects } =
    useSettings();

  const labels = {
    title:
      language === "hi"
        ? "सेटिंग्स"
        : language === "hinglish"
          ? "Settings"
          : "Settings",
    lang:
      language === "hi"
        ? "भाषा (Language)"
        : language === "hinglish"
          ? "Bhasha (Language)"
          : "Language",
    voice:
      language === "hi"
        ? "टीचर की आवाज़"
        : language === "hinglish"
          ? "Teacher Voice"
          : "Tutor Voice",
    theme:
      language === "hi"
        ? "थीम (Theme)"
        : language === "hinglish"
          ? "Theme"
          : "Theme",
    light:
      language === "hi" ? "दिन (Light)" : language === "hinglish" ? "Light" : "Light",
    dark:
      language === "hi" ? "रात (Dark)" : language === "hinglish" ? "Dark" : "Dark",
    reactions:
      language === "hi"
        ? "किरदारों के रिएक्शन"
        : language === "hinglish"
          ? "Character reactions"
          : "Character reactions",
    sound:
      language === "hi"
        ? "गेम साउंड (Sound)"
        : language === "hinglish"
          ? "Sound effects"
          : "Sound effects",
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open settings"
        className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-card text-xs font-semibold text-mid transition hover:text-ink focus-visible:outline-2 focus-visible:outline-plot ${
          compact ? "min-w-[44px] px-2.5" : "px-3"
        }`}
      >
        <Settings className="h-4 w-4" />
        {!compact && <span>{labels.title}</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={labels.title}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-card p-5 text-ink shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-base font-bold">{labels.title}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close settings"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line bg-well text-mid hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{labels.lang}</span>
                <LanguageToggle />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <UserCheck className="h-4 w-4 text-plot" />
                  {labels.voice}
                </span>
                <VoiceGenderToggle />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{labels.theme}</span>
                <div className="inline-flex rounded-xl border border-line bg-well p-1">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                      settings.theme === "light"
                        ? "bg-card text-ink shadow-sm"
                        : "text-mid hover:text-ink"
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    {labels.light}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                      settings.theme === "dark"
                        ? "bg-card text-ink shadow-sm"
                        : "text-mid hover:text-ink"
                    }`}
                  >
                    <Moon className="h-3.5 w-3.5" />
                    {labels.dark}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-plot" />
                  {labels.reactions}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.characterReactions}
                  onClick={() =>
                    setCharacterReactions(!settings.characterReactions)
                  }
                  className={`min-h-[36px] min-w-[64px] rounded-xl px-3 text-xs font-bold transition ${
                    settings.characterReactions
                      ? "bg-plot text-white"
                      : "border border-line bg-well text-mid"
                  }`}
                >
                  {settings.characterReactions ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium">
                  {settings.soundEffects ? (
                    <Volume2 className="h-4 w-4 text-plot" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-muted" />
                  )}
                  {labels.sound}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.soundEffects}
                  onClick={() => setSoundEffects(!settings.soundEffects)}
                  className={`min-h-[36px] min-w-[64px] rounded-xl px-3 text-xs font-bold transition ${
                    settings.soundEffects
                      ? "bg-plot text-white"
                      : "border border-line bg-well text-mid"
                  }`}
                >
                  {settings.soundEffects ? "ON" : "OFF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
