import type {
  LanguageCode,
  LocalizedTopicContent,
  QuestionItem,
} from "@/types/question";

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: "English",
  hi: "हिंदी",
  hinglish: "Hinglish",
};

export const LANGUAGE_SHORT_LABELS: Record<LanguageCode, string> = {
  en: "EN",
  hi: "हिंदी",
  hinglish: "Hinglish",
};

export function resolveMediaUrl(path?: string | null): string {
  if (!path) return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "") ?? "";
  if (!base) return trimmed;
  return `${base}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

export function getLocalizedTopicContent(
  question: QuestionItem,
  lang: LanguageCode
): LocalizedTopicContent {
  const entry = question.languages?.[lang] ?? question.languages?.en;

  return {
    simple_explanation:
      entry?.simple_explanation || question.simple_explanation,
    missing_basics:
      entry?.missing_basics && entry.missing_basics.length > 0
        ? entry.missing_basics
        : question.missing_basics,
    real_life_example: entry?.real_life_example || question.real_life_example,
    funny_example: entry?.funny_example || question.funny_example,
    exam_answer: entry?.exam_answer || question.exam_answer,
    key_points:
      entry?.key_points && entry.key_points.length > 0
        ? entry.key_points
        : question.key_points,
    game_explanations: entry?.game_explanations,
    voice_script: entry?.voice_script || question.simple_explanation,
    ssml: entry?.ssml,
    audio_file: entry?.audio_file,
    audio_duration_seconds: entry?.audio_duration_seconds,
    sentence_timings: entry?.sentence_timings,
    captions: entry?.captions ?? [],
    video_steps: entry?.video_steps ?? [],
    checkpoint: entry?.checkpoint ?? {
      question: "",
      options: [],
      correct_option: 0,
      explanation: "",
    },
  };
}
