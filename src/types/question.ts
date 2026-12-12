export type GameQuestionType = "mcq" | "true_false" | "match" | "fill_blank";

export interface McqGameItem {
  id: string;
  type: "mcq";
  prompt: string;
  options: string[];
  answer_index: number;
  explanation: string;
}

export interface TrueFalseGameItem {
  id: string;
  type: "true_false";
  prompt: string;
  answer: boolean;
  explanation: string;
}

export interface MatchPair {
  left: string;
  right: string;
}

export interface MatchGameItem {
  id: string;
  type: "match";
  prompt: string;
  pairs: MatchPair[];
  explanation: string;
}

export interface FillBlankGameItem {
  id: string;
  type: "fill_blank";
  prompt: string;
  acceptable_answers: string[];
  hint?: string;
  explanation: string;
}

export type GameQuestionItem =
  | McqGameItem
  | TrueFalseGameItem
  | MatchGameItem
  | FillBlankGameItem;

export interface MissingBasicItem {
  term: string;
  explanation: string;
}

export type LanguageCode = "en" | "hi" | "hinglish";

export type VideoStepName =
  | "hook"
  | "what_is_it"
  | "real_life"
  | "funny"
  | "exam_point"
  | "quick_check"
  | "recap";

export interface CaptionLine {
  start_seconds: number;
  end_seconds: number;
  text: string;
  highlight_terms?: string[];
}

export interface SentenceTiming {
  start_seconds: number;
  end_seconds: number;
  text: string;
}

export interface VideoStep {
  step_name: VideoStepName;
  label?: string;
  start_seconds: number;
  end_seconds: number;
  on_screen_text: string;
  visual_description: string;
  voice_script: string;
  caption: string;
}

export interface VideoCheckpoint {
  question: string;
  options: string[];
  correct_option: number;
  explanation: string;
}

export interface LocalizedTopicContent {
  simple_explanation: string;
  missing_basics: MissingBasicItem[];
  real_life_example: string;
  funny_example: string;
  exam_answer: string;
  key_points: string[];
  game_explanations?: Record<string, string>;
  voice_script: string;
  ssml?: string;
  audio_file?: string;
  audio_duration_seconds?: number;
  sentence_timings?: SentenceTiming[];
  captions?: CaptionLine[];
  video_steps?: VideoStep[];
  checkpoint?: VideoCheckpoint;
}

export interface QuestionItem {
  id: string;
  question: string;
  marks: number | null;
  subject: string;
  chapter: string;
  section: string;
  topic: string;
  order: number;
  prerequisites: string[];
  simple_explanation: string;
  missing_basics: MissingBasicItem[];
  real_life_example: string;
  funny_example: string;
  exam_answer: string;
  key_points: string[];
  game_questions: GameQuestionItem[];
  // In-app short topic video fields (developer-added local assets only)
  video_file: string;
  video_title: string;
  video_duration_seconds: number;
  video_script: string;
  video_thumbnail?: string;
  // Multilingual voice, captions, and 7-step interactive video data
  languages?: Partial<Record<LanguageCode, LocalizedTopicContent>>;
}

export interface QuestionBankFile {
  version: string;
  updated_at: string | null;
  subjects: string[];
  questions: QuestionItem[];
}

export type LevelStage = "learn" | "practice" | "challenge" | "boss";

export interface TopicProgress {
  completedStages: LevelStage[];
  stars: number; // 0 to 3
  bestScore: number;
  mistakesCount: number;
  lastPracticedAt: string | null;
}

export interface StudentProgress {
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  badges: string[];
  lastTopicId: string | null;
  topics: Record<string, TopicProgress>;
  chapterBossBest: Record<string, { stars: number; bestScore: number }>;
  videoPositions: Record<string, number>;
  languageMode: LanguageCode;
  completedCheckpoints?: string[];
}
