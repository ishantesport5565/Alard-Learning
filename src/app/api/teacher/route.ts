import { NextResponse } from "next/server";
import { getTeacherProvider } from "@/lib/ai/provider";
import { getPrerequisitesForQuestion, getQuestionById } from "@/lib/questions";
import type { TeacherChatMessage } from "@/lib/ai/types";

interface TeacherApiPayload {
  questionId?: string;
  messages?: TeacherChatMessage[];
  languageMode?: "english" | "hinglish";
  stage?: "learn" | "practice" | "challenge" | "boss";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as TeacherApiPayload;
    const questionId = body.questionId?.trim();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!questionId) {
      return NextResponse.json(
        { error: "Missing questionId in request body." },
        { status: 400 }
      );
    }

    const question = getQuestionById(questionId);
    if (!question) {
      return NextResponse.json(
        { error: "Question not found in question bank." },
        { status: 404 }
      );
    }

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "At least one message is required." },
        { status: 400 }
      );
    }

    const prerequisites = getPrerequisitesForQuestion(question).map((p) => ({
      id: p.id,
      topic: p.topic,
      simple_explanation: p.simple_explanation,
    }));

    const provider = getTeacherProvider();
    const result = await provider.generateReply({
      messages: messages.slice(-12),
      context: {
        question,
        prerequisites,
        languageMode: body.languageMode === "hinglish" ? "hinglish" : "english",
        stage: body.stage ?? "learn",
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to reach AI teacher.";
    const status = message.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
