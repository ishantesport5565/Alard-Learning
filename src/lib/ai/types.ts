import type { LanguageCode, QuestionItem } from "@/types/question";

export interface TeacherChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TeacherRequestContext {
  question: QuestionItem;
  prerequisites: Array<{ id: string; topic: string; simple_explanation: string }>;
  languageMode: LanguageCode;
  stage: "learn" | "practice" | "challenge" | "boss";
}

export interface TeacherReply {
  reply: string;
  provider: string;
}

export interface TeacherProvider {
  readonly name: string;
  generateReply(params: {
    messages: TeacherChatMessage[];
    context: TeacherRequestContext;
  }): Promise<TeacherReply>;
}
