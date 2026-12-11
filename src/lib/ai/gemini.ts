import { GoogleGenAI } from "@google/genai";
import { buildTeacherSystemPrompt } from "./systemPrompt";
import type {
  TeacherChatMessage,
  TeacherProvider,
  TeacherReply,
  TeacherRequestContext,
} from "./types";

export class GeminiTeacherProvider implements TeacherProvider {
  readonly name = "gemini";

  async generateReply(params: {
    messages: TeacherChatMessage[];
    context: TeacherRequestContext;
  }): Promise<TeacherReply> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const ai = new GoogleGenAI({ apiKey });

    const systemInstruction = buildTeacherSystemPrompt(params.context);
    const contents = params.messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        maxOutputTokens: 500,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Empty response received from Gemini.");
    }

    return {
      reply: text,
      provider: this.name,
    };
  }
}
