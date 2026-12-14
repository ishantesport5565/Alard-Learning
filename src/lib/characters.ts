import rawCharacters from "../../data/characters.json";
import rawMapping from "../../data/level-characters.json";
import type { LanguageCode } from "@/types/question";

export type CharacterRole =
  | "practice_guide"
  | "challenge_rival"
  | "boss_antagonist";

export type CharacterExpression = "idle" | "happy" | "hit" | "win" | "lose";

export type CharacterStyleVariant =
  | "sorcerer_mentor"
  | "masked_rival"
  | "shadow_boss";

export interface CharacterDialogue {
  intro: string;
  correct: string;
  wrong: string;
  victory: string;
  defeat: string;
}

export interface CharacterDefinition {
  id: string;
  display_name: Record<LanguageCode, string>;
  role: CharacterRole;
  archetype: string;
  accent_color: string;
  emblem: "practice" | "challenge" | "boss";
  style_variant: CharacterStyleVariant;
  portraits: Record<CharacterExpression, string>;
  dialogue: Record<LanguageCode, CharacterDialogue>;
}

interface CharactersFile {
  version: string;
  characters: CharacterDefinition[];
}

interface LevelCharactersFile {
  version: string;
  levels: Record<
    string,
    {
      practice_guide: string;
      challenge_rival: string;
      boss_antagonist: string;
    }
  >;
}

const charactersData = rawCharacters as CharactersFile;
const mappingData = rawMapping as LevelCharactersFile;

export function getCharacterById(id: string): CharacterDefinition | undefined {
  return charactersData.characters.find((c) => c.id === id);
}

export function getLevelCharacters(levelId: string): {
  practice_guide: CharacterDefinition;
  challenge_rival: CharacterDefinition;
  boss_antagonist: CharacterDefinition;
} {
  const mapped = mappingData.levels[levelId];
  const fallbackGuide = charactersData.characters[0];
  const fallbackRival = charactersData.characters[1] ?? charactersData.characters[0];
  const fallbackBoss = charactersData.characters[2] ?? charactersData.characters[0];

  return {
    practice_guide:
      (mapped && getCharacterById(mapped.practice_guide)) || fallbackGuide,
    challenge_rival:
      (mapped && getCharacterById(mapped.challenge_rival)) || fallbackRival,
    boss_antagonist:
      (mapped && getCharacterById(mapped.boss_antagonist)) || fallbackBoss,
  };
}
