import { GeminiTeacherProvider } from "./gemini";
import type { TeacherProvider } from "./types";

/**
 * Central provider factory. To swap AI providers later (e.g. OpenAI, Anthropic, local),
 * implement TeacherProvider and add a case here controlled by AI_PROVIDER in .env.
 */
export function getTeacherProvider(): TeacherProvider {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase().trim();

  switch (provider) {
    case "gemini":
    default:
      return new GeminiTeacherProvider();
  }
}
