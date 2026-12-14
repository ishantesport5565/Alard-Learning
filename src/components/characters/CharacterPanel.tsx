"use client";

import { Heart, ShieldAlert } from "lucide-react";
import { AnimePortrait } from "@/components/characters/AnimePortrait";
import { CategoryEmblem } from "@/components/illustrations/CategoryEmblems";
import type {
  CharacterDefinition,
  CharacterExpression,
} from "@/lib/characters";
import type { LanguageCode } from "@/types/question";

interface CharacterPanelProps {
  character: CharacterDefinition;
  expression: CharacterExpression;
  dialogue: string;
  language: LanguageCode;
  showReactions: boolean;
  isBoss?: boolean;
  bossHp?: number;
  bossMaxHp?: number;
  playerHearts?: number;
  maxHearts?: number;
}

export function CharacterPanel({
  character,
  expression,
  dialogue,
  language,
  showReactions,
  isBoss = false,
  bossHp = 100,
  bossMaxHp = 100,
  playerHearts = 3,
  maxHearts = 3,
}: CharacterPanelProps) {
  const roleLabel =
    character.role === "practice_guide"
      ? language === "hi"
        ? "अभ्यास गुरु"
        : language === "hinglish"
          ? "Practice Mentor"
          : "Practice Mentor"
      : character.role === "challenge_rival"
        ? language === "hi"
          ? "चुनौती प्रतिद्वंद्वी"
          : language === "hinglish"
            ? "Challenge Rival"
            : "Challenge Rival"
        : language === "hi"
          ? "बॉस प्रतिद्वंद्वी"
          : language === "hinglish"
            ? "Boss Antagonist"
            : "Boss Antagonist";

  const hpPct = Math.max(0, Math.min(100, Math.round((bossHp / bossMaxHp) * 100)));

  return (
    <aside
      aria-label={character.display_name[language]}
      className="rounded-2xl border border-line bg-card p-4 shadow-sm"
      style={{
        borderColor: `${character.accent_color}55`,
      }}
    >
      <div className="flex items-center gap-3.5 lg:flex-col lg:items-start">
        <AnimePortrait
          character={character}
          expression={expression}
          alt={`${character.display_name[language]} — ${character.archetype}`}
          className="h-20 w-20 shrink-0 lg:h-28 lg:w-28"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <CategoryEmblem kind={character.emblem} className="h-5 w-5 shrink-0" />
            <span
              className="rounded-full px-2 py-0.5 text-[11px] font-bold uppercase"
              style={{
                backgroundColor: `${character.accent_color}22`,
                color: character.accent_color,
              }}
            >
              {roleLabel}
            </span>
          </div>
          <h3 className="mt-1 truncate text-base font-extrabold text-ink">
            {character.display_name[language]}
          </h3>
          <p className="truncate text-xs text-mid">{character.archetype}</p>
        </div>
      </div>

      {isBoss && (
        <div className="mt-3 space-y-2 rounded-xl border border-line bg-well p-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-ink">
              <ShieldAlert className="h-3.5 w-3.5 text-plot" />
              Boss HP
            </span>
            <span className="font-mono text-mid">{hpPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-card">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${hpPct}%`,
                backgroundColor: character.accent_color,
              }}
            />
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="font-semibold text-mid">Your Hearts</span>
            <div className="flex items-center gap-1" aria-label={`${playerHearts} of ${maxHearts} hearts`}>
              {Array.from({ length: maxHearts }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < playerHearts
                      ? "fill-rose-500 text-rose-500"
                      : "text-muted opacity-40"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {showReactions && dialogue && (
        <div className="mt-3 rounded-xl border border-line bg-paper p-3 text-xs leading-relaxed text-ink">
          “{dialogue}”
        </div>
      )}
    </aside>
  );
}
