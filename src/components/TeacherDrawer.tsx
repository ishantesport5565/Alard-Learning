"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { loadProgress, setLanguageMode } from "@/lib/storage";
import type { LevelStage, QuestionItem } from "@/types/question";
import type { TeacherChatMessage } from "@/lib/ai/types";

interface TeacherDrawerProps {
  question: QuestionItem;
  prerequisites?: QuestionItem[];
  stage: LevelStage;
  externalPrompt?: { text: string; id: number } | null;
}

const LOST_PATTERNS =
  /\b(lost|confused|don'?t understand|samajh nahi|samajh ni|basic|scratch|what is|kya hota|prerequisite)\b/i;

export function TeacherDrawer({
  question,
  prerequisites = [],
  stage,
  externalPrompt = null,
}: TeacherDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [languageMode, setMode] = useState<"english" | "hinglish">("english");
  const [messages, setMessages] = useState<TeacherChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestPrereq, setSuggestPrereq] = useState(false);

  useEffect(() => {
    setMode(loadProgress().languageMode);
  }, []);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content:
          languageMode === "hinglish"
            ? `Hey! Main Aarav hoon. "${question.topic}" mein kahin atke ho ya hint chahiye? Seedha pucho!`
            : `Hey! I'm Aarav. Stuck anywhere on "${question.topic}" or want a quick hint? Ask me anything!`,
      },
    ]);
    setSuggestPrereq(false);
  }, [question.id, question.topic, languageMode]);

  const toggleLanguage = () => {
    const next = languageMode === "english" ? "hinglish" : "english";
    setMode(next);
    setLanguageMode(next);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    if (prerequisites.length > 0 && LOST_PATTERNS.test(text)) {
      setSuggestPrereq(true);
    }

    const nextMessages: TeacherChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          messages: nextMessages,
          languageMode,
          stage,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        suggestedPrerequisite?: { id: string; topic: string } | null;
      };
      if (!res.ok || !data.reply) {
        setMessages([
          ...nextMessages,
          {
            role: "assistant",
            content:
              data.error ||
              "Looks like I couldn't reach the study room right now. Check your GEMINI_API_KEY in .env or try again in a moment.",
          },
        ]);
      } else {
        setMessages([
          ...nextMessages,
          { role: "assistant", content: data.reply },
        ]);
        if (
          data.suggestedPrerequisite ||
          (prerequisites.length > 0 &&
            /learn this first|prerequisite|basics first|pehle/i.test(data.reply))
        ) {
          setSuggestPrereq(true);
        }
      }
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            "You seem to be offline right now — the written explanation, examples, and practice rounds still work completely offline!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!externalPrompt) return;
    setIsOpen(true);
    void sendMessage(externalPrompt.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt?.id]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed right-4 bottom-20 z-30 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 active:scale-95"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Ask Aarav</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chat with Aarav, your AI teacher"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
        >
          <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-cyan-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-100">
                  Aarav · Senior Tutor
                </h2>
                <p className="truncate text-xs text-slate-400">
                  {question.topic}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLanguage}
                className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-cyan-300"
              >
                {languageMode === "hinglish" ? "Hinglish: ON" : "English"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close tutor chat"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-indigo-500 text-white"
                      : "border border-slate-800 bg-slate-900 text-slate-100"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {suggestPrereq && prerequisites.length > 0 && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
                <p className="text-xs font-bold text-amber-200">
                  Quick Prerequisite Refresher
                </p>
                <p className="mt-1 text-xs text-amber-100/80">
                  Want to jump back and review the earlier topic first?
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {prerequisites.map((p) => (
                    <Link
                      key={p.id}
                      href={`/learn/${p.id}`}
                      onClick={() => setIsOpen(false)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-amber-500/20 px-3 text-xs font-semibold text-amber-200"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{p.topic}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="text-xs text-slate-400">
                Aarav is thinking...
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 bg-slate-950 p-3">
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {[
                "Explain like I'm totally lost",
                "Give me a quick hint",
                "Test me with 1 question",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  languageMode === "hinglish"
                    ? "Apna doubt yahan pucho..."
                    : "Ask your doubt here..."
                }
                className="min-h-[48px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-indigo-500 text-white disabled:opacity-40"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
