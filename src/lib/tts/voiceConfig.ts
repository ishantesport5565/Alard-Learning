import type { LanguageCode } from "@/types/question";

export type VoiceGender = "male" | "female";

export interface VoiceProfile {
  shortName: string;
  displayName: string;
  rate: string;
  pitch: string;
  langTag: string;
  tutorRoleLabel: string;
}

export interface WordBoundary {
  text: string;
  offsetMs: number;
  durationMs: number;
}

export interface SentenceBoundary {
  text: string;
  offsetMs: number;
  durationMs: number;
}

/**
 * Single source of truth for TTS voice routing across all levels,
 * sections, quizzes, sketch videos, and the AI teacher chatbot.
 */
export const VOICE_PROFILES: Record<
  LanguageCode,
  Record<VoiceGender, VoiceProfile>
> = {
  en: {
    male: {
      shortName: "en-US-BrianMultilingualNeural",
      displayName: "Brian Multilingual",
      rate: "+0%",
      pitch: "+0Hz",
      langTag: "en-US",
      tutorRoleLabel: "Om · Brian",
    },
    female: {
      shortName: "en-IN-NeerjaExpressiveNeural",
      displayName: "Neerja Expressive",
      rate: "+0%",
      pitch: "+0Hz",
      langTag: "en-IN",
      tutorRoleLabel: "Om · Neerja",
    },
  },
  hi: {
    male: {
      shortName: "hi-IN-MadhurNeural",
      displayName: "Madhur",
      rate: "+4%",
      pitch: "-3Hz",
      langTag: "hi-IN",
      tutorRoleLabel: "Om · Madhur",
    },
    female: {
      shortName: "hi-IN-SwaraNeural",
      displayName: "Swara",
      rate: "+0%",
      pitch: "+0Hz",
      langTag: "hi-IN",
      tutorRoleLabel: "Om · Swara",
    },
  },
  hinglish: {
    male: {
      shortName: "hi-IN-MadhurNeural",
      displayName: "Madhur",
      rate: "+3%",
      pitch: "-2Hz",
      langTag: "hi-IN",
      tutorRoleLabel: "Om · Madhur",
    },
    female: {
      shortName: "hi-IN-SwaraNeural",
      displayName: "Swara",
      rate: "+0%",
      pitch: "+0Hz",
      langTag: "hi-IN",
      tutorRoleLabel: "Om · Swara",
    },
  },
};

export function getVoiceProfile(
  language: LanguageCode,
  gender: VoiceGender
): VoiceProfile {
  return VOICE_PROFILES[language]?.[gender] ?? VOICE_PROFILES.en.male;
}

const HINGLISH_PHONETIC_MAP: Record<string, string> = {
  dekho: "देखो",
  samjho: "समझो",
  samajh: "समझ",
  aaya: "आया",
  aayega: "आएगा",
  aata: "आता",
  aati: "आती",
  kyunki: "क्योंकि",
  matlab: "मतलब",
  yaani: "यानी",
  yani: "यानी",
  lekin: "लेकिन",
  agar: "अगर",
  toh: "तो",
  hai: "है",
  hain: "हैं",
  nahi: "नहीं",
  kya: "क्या",
  aur: "और",
  bas: "बस",
  jab: "जब",
  par: "पर",
  se: "से",
  ko: "को",
  ke: "के",
  ka: "का",
  ki: "की",
  mein: "में",
  ek: "एक",
  hota: "होता",
  hoti: "होती",
  hote: "होते",
  karo: "करो",
  karke: "करके",
  karna: "करना",
  karoge: "करोगे",
  jaata: "जाता",
  jaati: "जाती",
  yaad: "याद",
  rakhna: "रखना",
  chalo: "चलो",
  bilkul: "बिल्कुल",
  aasaan: "आसान",
  seedha: "सीधा",
  sabko: "सबको",
  lagta: "लगता",
  andar: "अंदर",
  bahar: "बाहर",
  baad: "बाद",
  pehle: "पहले",
  dekhte: "देखते",
  tum: "तुम",
  aap: "आप",
  yahan: "यहाँ",
  wahan: "वहाँ",
  sirf: "सिर्फ",
  bhi: "भी",
  phir: "फिर",
  isliye: "इसलिए",
  wala: "वाला",
  wale: "वाले",
  wali: "वाली",
  batao: "बताओ",
  socho: "सोचो",
  likho: "लिखो",
  likha: "लिखा",
  likh: "लिख",
  samjhao: "समझाओ",
  pucho: "पूछो",
  shabash: "शाबाश",
  bahut: "बहुत",
  badhiya: "बढ़िया",
  sahi: "सही",
  galat: "गलत",
  kaam: "काम",
  chhota: "छोटा",
  bada: "बड़ा",
  baar: "बार",
  chipka: "चिपका",
  deta: "देता",
  deti: "देती",
  milega: "मिलेगा",
  maine: "मैंने",
  yeh: "यह",
  woh: "वह",
  kisi: "किसी",
  koi: "कोई",
  sab: "सब",
  itna: "इतना",
  kaise: "कैसे",
  kyun: "क्यूँ",
  kahan: "कहाँ",
  kaun: "कौन",
  kab: "कब",
  tak: "तक",
  hua: "हुआ",
  hui: "हुई",
  hue: "हुए",
  gaya: "गया",
  gayi: "गई",
  kahin: "कहीं",
  atke: "अटके",
  chahiye: "चाहिए",
  apna: "अपना",
  sa: "सा",
  si: "सी",
  us: "उस",
  unhe: "उन्हें",
};

/**
 * Clean markdown and expand code operators for natural TTS pronunciation
 * while keeping Hinglish Hindi words accurately pronounced by Madhur / Swara.
 */
export function prepareSpeechText(
  rawText: string,
  language: LanguageCode
): string {
  let clean = rawText
    .replace(/```[\s\S]*?```/g, " code snippet ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_#]/g, " ")
    .replace(/["']/g, "")
    .replace(/\s*!=\s*/g, " not equals ")
    .replace(/\s*==\s*/g, " double equals ")
    .replace(/\s*->\s*/g, " gives ")
    .replace(/\s*\*\s*/g, " times ")
    .replace(/\s*\+\s*/g, " plus ")
    .replace(/\s+/g, " ")
    .trim();

  if (language === "hinglish" && clean) {
    clean = clean.replace(/\b([A-Za-z]+)\b/g, (word) => {
      const mapped = HINGLISH_PHONETIC_MAP[word.toLowerCase()];
      return mapped ?? word;
    });
  }

  return clean;
}
