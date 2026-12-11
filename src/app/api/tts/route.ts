import { NextResponse } from "next/server";
import type { LanguageCode } from "@/types/question";

interface TtsPayload {
  text?: string;
  language?: LanguageCode;
}

const GCLOUD_VOICES: Record<LanguageCode, { languageCode: string; name: string }> = {
  en: { languageCode: "en-IN", name: "en-IN-Neural2-B" },
  hi: { languageCode: "hi-IN", name: "hi-IN-Neural2-B" },
  hinglish: { languageCode: "hi-IN", name: "hi-IN-Neural2-B" },
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TtsPayload;
    const text = body.text?.trim();
    const language: LanguageCode =
      body.language === "hi" || body.language === "hinglish" ? body.language : "en";

    if (!text) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    const apiKey = process.env.GOOGLE_TTS_API_KEY?.trim();
    if (!apiKey) {
      // Zero-cost mode: let the client use the device's built-in en-IN / hi-IN voice
      return NextResponse.json({ fallback: "browser" });
    }

    const voice = GCLOUD_VOICES[language];
    const cleanText = text.replace(/[*_`#]/g, "").slice(0, 1200);

    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: cleanText },
          voice,
          audioConfig: {
            audioEncoding: "MP3",
            speakingRate: 0.96,
          },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ fallback: "browser" });
    }

    const data = (await res.json()) as { audioContent?: string };
    if (!data.audioContent) {
      return NextResponse.json({ fallback: "browser" });
    }

    return NextResponse.json({
      audioBase64: data.audioContent,
      mimeType: "audio/mp3",
    });
  } catch {
    return NextResponse.json({ fallback: "browser" });
  }
}
