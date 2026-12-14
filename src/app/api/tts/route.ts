import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import type { LanguageCode } from "@/types/question";
import {
  getVoiceProfile,
  prepareSpeechText,
  type SentenceBoundary,
  type VoiceGender,
  type VoiceProfile,
  type WordBoundary,
} from "@/lib/tts/voiceConfig";

interface TtsPayload {
  text?: string;
  language?: LanguageCode;
  gender?: VoiceGender;
  withBoundaries?: boolean;
}

interface MetadataEntry {
  Type?: string;
  Data?: {
    Offset?: number;
    Duration?: number;
    text?: {
      Text?: string;
    };
  };
}

function parseBoundaryChunks(rawChunks: string[]): {
  wordBoundaries: WordBoundary[];
  sentenceBoundaries: SentenceBoundary[];
} {
  const wordBoundaries: WordBoundary[] = [];
  const sentenceBoundaries: SentenceBoundary[] = [];

  for (const chunk of rawChunks) {
    // Metadata stream may emit single or concatenated JSON objects
    const normalized = chunk.trim();
    if (!normalized) continue;
    try {
      const parsed = JSON.parse(normalized) as { Metadata?: MetadataEntry[] };
      const list = parsed.Metadata ?? [];
      for (const entry of list) {
        const text = entry.Data?.text?.Text?.trim() ?? "";
        const offsetMs = Math.round((entry.Data?.Offset ?? 0) / 10000);
        const durationMs = Math.round((entry.Data?.Duration ?? 0) / 10000);
        if (!text) continue;
        if (entry.Type === "WordBoundary") {
          wordBoundaries.push({ text, offsetMs, durationMs });
        } else if (entry.Type === "SentenceBoundary") {
          sentenceBoundaries.push({ text, offsetMs, durationMs });
        }
      }
    } catch {
      // Ignore partial or malformed metadata frame
    }
  }

  return { wordBoundaries, sentenceBoundaries };
}

async function synthesizeEdgeTts(
  spokenText: string,
  profile: VoiceProfile,
  withBoundaries: boolean
): Promise<{
  audioBase64: string;
  wordBoundaries: WordBoundary[];
  sentenceBoundaries: SentenceBoundary[];
  durationMs: number;
}> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 8000,
    synthesisTimeoutMs: 18000,
  });

  try {
    await tts.setMetadata(
      profile.shortName,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
      {
        wordBoundaryEnabled: withBoundaries,
        sentenceBoundaryEnabled: withBoundaries,
      }
    );

    const { audioStream, metadataStream } = tts.toStream(spokenText, {
      rate: profile.rate,
      pitch: profile.pitch,
    });

    const audioChunks: Buffer[] = [];
    const rawMetaChunks: string[] = [];

    audioStream.on("data", (chunk: Buffer | Uint8Array) => {
      audioChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });

    if (metadataStream) {
      metadataStream.on("data", (chunk: Buffer | string) => {
        rawMetaChunks.push(
          typeof chunk === "string" ? chunk : chunk.toString("utf-8")
        );
      });
    }

    await new Promise<void>((resolve, reject) => {
      audioStream.on("end", resolve);
      audioStream.on("error", reject);
    });

    const audioBuffer = Buffer.concat(audioChunks);
    if (audioBuffer.length < 200) {
      throw new Error("Empty TTS audio returned");
    }

    const { wordBoundaries, sentenceBoundaries } =
      parseBoundaryChunks(rawMetaChunks);

    const lastWord = wordBoundaries[wordBoundaries.length - 1];
    const lastSent = sentenceBoundaries[sentenceBoundaries.length - 1];
    const durationMs = Math.max(
      lastWord ? lastWord.offsetMs + lastWord.durationMs : 0,
      lastSent ? lastSent.offsetMs + lastSent.durationMs : 0
    );

    return {
      audioBase64: audioBuffer.toString("base64"),
      wordBoundaries,
      sentenceBoundaries,
      durationMs,
    };
  } finally {
    tts.close();
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TtsPayload;
    const rawText = body.text?.trim() ?? "";
    const language: LanguageCode =
      body.language === "hi" || body.language === "hinglish"
        ? body.language
        : "en";
    const gender: VoiceGender = body.gender === "female" ? "female" : "male";
    const withBoundaries = body.withBoundaries !== false;

    if (!rawText) {
      return NextResponse.json({ error: "Missing text" }, { status: 400 });
    }

    const profile = getVoiceProfile(language, gender);
    const spokenText = prepareSpeechText(rawText, language).slice(0, 2600);
    if (!spokenText) {
      return NextResponse.json({ error: "Empty spoken text" }, { status: 400 });
    }

    // Try Edge TTS neural voices (Brian Multilingual / Madhur / Neerja / Swara)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await synthesizeEdgeTts(
          spokenText,
          profile,
          withBoundaries
        );
        return NextResponse.json({
          audioBase64: result.audioBase64,
          mimeType: "audio/mp3",
          voiceShortName: profile.shortName,
          voiceLabel: profile.displayName,
          wordBoundaries: result.wordBoundaries,
          sentenceBoundaries: result.sentenceBoundaries,
          durationMs: result.durationMs,
        });
      } catch {
        // Retry once on transient WebSocket close
      }
    }

    return NextResponse.json({
      fallback: "browser",
      voiceShortName: profile.shortName,
      voiceLabel: profile.displayName,
    });
  } catch {
    return NextResponse.json({ fallback: "browser" });
  }
}
