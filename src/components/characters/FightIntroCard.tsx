"use client";

import { ArrowRight } from "lucide-react";
import { AnimePortrait } from "@/components/characters/AnimePortrait";
import { CategoryEmblem } from "@/components/illustrations/CategoryEmblems";
import type { CharacterDefinition } from "@/lib/characters";
import type { LanguageCode } from "@/types/question";

interface FightIntroCardProps {
  levelLabel: string;
  modeLabel: string;
  character: CharacterDefinition;
  language: LanguageCode;
  onStart: () => void;
}

export function FightIntroCard({
  levelLabel,
  modeLabel,
  character,
  language,
  onStart,
}: FightIntroCardProps) {
  const headline =
    language === "hi"
      ? `${levelLabel} ${modeLabel}: सामने हैं ${character.display_name.hi}`
      : language === "hinglish"
        ? `${levelLabel} ${modeLabel}: saamne hain ${character.display_name.hinglish}`
        : `${levelLabel} ${modeLabel}: meet ${character.display_name.en}`;

  const cta =
    language === "hi"
      ? "शुरू करें"
      : language === "hinglish"
        ? "Start Karo"
        : "Begin";

  return (
    <section
      className="rounded-2xl border border-line bg-card p-6 text-center shadow-sm"
      style={{ borderColor: `${character.accent_color}66` }}
    >
      <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-well px-3 py-1 text-xs font-bold text-ink">
        <CategoryEmblem kind={character.emblem} className="h-5 w-5" />
        <span>{modeLabel}</span>
      </div>

      <div className="mt-4 flex justify-center">
        <AnimePortrait
          character={character}
          expression="idle"
          alt={`${character.display_name[language]} — ${character.archetype}`}
          className="h-28 w-28"
        />
      </div>

      <h2 className="mt-4 text-lg font-extrabold text-ink">{headline}</h2>
      <p className="mt-1 text-xs font-semibold text-mid">
        {character.archetype}
      </p>

      <blockquote className="mx-auto mt-4 max-w-md rounded-xl border border-line bg-paper p-3.5 text-sm text-ink">
        “{character.dialogue[language].intro}”
      </blockquote>

      <button
        type="button"
        onClick={onStart}
        className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white transition active:scale-[0.99]"
        style={{ backgroundColor: character.accent_color }}
      >
        <span>{cta}</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </section>
  );
}
