import { GeminiTeacherProvider } from "./gemini";
import { LocalTeacherProvider } from "./local";
import type { TeacherProvider } from "./types";

/**
 * Central provider factory.
 * - Uses Gemini when AI_PROVIDER=gemini AND GEMINI_API_KEY is configured.
 * - Automatically falls back to the built-in zero-API LocalTeacherProvider
 *   when no API key is set (or when AI_PROVIDER=local), so the app works
 *   100% out of the box with zero external API setup.
 */
export function getTeacherProvider(): TeacherProvider {
  const provider = (process.env.AI_PROVIDER || "auto").toLowerCase().trim();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const hasGeminiKey = Boolean(
    apiKey && apiKey !== "your_gemini_api_key_here"
  );

  if (provider === "local") {
    return new LocalTeacherProvider();
  }

  if (provider === "gemini" && hasGeminiKey) {
    return new GeminiTeacherProvider();
  }

  if (provider === "auto" && hasGeminiKey) {
    return new GeminiTeacherProvider();
  }

  return new LocalTeacherProvider();
}
