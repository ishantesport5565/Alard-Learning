"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  MessageCircle,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ListenExplanationButton } from "@/components/ListenExplanationButton";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { useSettings, VoiceGenderToggle } from "@/lib/settings";
import { useAudioManager } from "@/lib/tts/audioManager";
import { getVoiceProfile, prepareSpeechText } from "@/lib/tts/voiceConfig";
import type { LanguageCode, LevelStage, QuestionItem } from "@/types/question";
import type { TeacherChatMessage } from "@/lib/ai/types";

interface TeacherDrawerProps {
  question: QuestionItem;
  prerequisites?: QuestionItem[];
  stage: LevelStage;
  externalPrompt?: { text: string; id: number } | null;
}

const LOST_PATTERNS =
  /\b(lost|confused|don'?t understand|samajh nahi|samajh ni|basic|scratch|what is|kya hota|prerequisite)\b/i;

function getGreeting(topic: string, lang: LanguageCode): string {
  if (lang === "hi") {
    return `नमस्ते! मैं ओम हूँ। "${topic}" में कहीं अटक रहे हो या छोटा hint चाहिए? सीधा पूछो!`;
  }
  if (lang === "hinglish") {
    return `Hey! Main Om hoon. "${topic}" mein kahin atke ho ya hint chahiye? Seedha pucho!`;
  }
  return `Hey! I'm Om. Stuck anywhere on "${topic}" or want a quick hint? Ask me anything!`;
}

function speakBrowser(text: string, langTag: string, language: LanguageCode) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = prepareSpeechText(text, language);
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = langTag;
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
}

export function TeacherDrawer({
  question,
  prerequisites = [],
  stage,
  externalPrompt = null,
}: TeacherDrawerProps) {
  const { language } = useLanguage();
  const { settings } = useSettings();
  const { claimPlayback, releasePlayback, synthesizeTts } = useAudioManager();
  const chatOwnerId = `teacher-chat-${question.id}`;
  const voiceProfile = getVoiceProfile(language, settings.voiceGender);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<TeacherChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestPrereq, setSuggestPrereq] = useState(false);

  // Voice replies off by default to save data
  const [speakReplies, setSpeakReplies] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const replyAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    setMicSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: getGreeting(question.topic, language),
      },
    ]);
    setSuggestPrereq(false);
  }, [question.id, question.topic, language]);

  const stopChatAudio = () => {
    if (replyAudioRef.current) {
      replyAudioRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    releasePlayback(chatOwnerId);
  };

  useEffect(() => {
    stopChatAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.voiceGender, language]);

  const speakText = async (text: string) => {
    if (!speakReplies) return;
    claimPlayback(chatOwnerId, stopChatAudio);
    const track = await synthesizeTts({
      text,
      language,
      gender: settings.voiceGender,
    });
    if (track && replyAudioRef.current) {
      replyAudioRef.current.src = track.audioUrl;
      await replyAudioRef.current.play().catch(() => undefined);
      return;
    }
    speakBrowser(text, voiceProfile.langTag, language);
  };

  const toggleMic = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec || isListening) return;

    const rec = new SpeechRec();
    rec.lang = language === "hi" ? "hi-IN" : "en-IN";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    setIsListening(true);
    rec.start();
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
          languageMode: language,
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
              "Looks like I couldn't reach the study room right now. Try again in a moment!",
          },
        ]);
      } else {
        setMessages([
          ...nextMessages,
          { role: "assistant", content: data.reply },
        ]);
        void speakText(data.reply);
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
            "You seem to be offline right now — the written explanation, audio, and practice rounds still work completely offline!",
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

  const quickPrompts =
    language === "hi"
      ? [
          "मुझे बिल्कुल समझ नहीं आया",
          "एक छोटा hint दो",
          "1 सवाल पूछो",
        ]
      : language === "hinglish"
        ? [
            "Mujhe basic se samjhao",
            "Ek chhota hint do",
            "1 quick question pucho",
          ]
        : [
            "Explain like I'm totally lost",
            "Give me a quick hint",
            "Test me with 1 question",
          ];

  return (
    <>
      <audio ref={replyAudioRef} className="hidden" />
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed right-4 bottom-20 z-30 inline-flex min-h-[52px] items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 active:scale-95"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Ask Om</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Chat with Om, your AI teacher"
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-cyan-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-100">
                  Om · Senior Tutor
                </h2>
                <p className="truncate text-xs text-slate-400">
                  {question.topic}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <VoiceGenderToggle compact />
              <LanguageToggle compact />
              <button
                type="button"
                onClick={() => {
                  if (speakReplies) {
                    stopChatAudio();
                  }
                  setSpeakReplies((v) => !v);
                }}
                aria-label={
                  speakReplies ? "Mute Om voice replies" : "Speak Om replies"
                }
                title={speakReplies ? "Voice replies ON" : "Voice replies OFF"}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold ${
                  speakReplies
                    ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                    : "border-slate-700 bg-slate-900 text-slate-400"
                }`}
              >
                {speakReplies ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close tutor chat"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300"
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
                  <div>{msg.content}</div>
                  {msg.role === "assistant" && (
                    <div className="mt-2 border-t border-slate-800/80 pt-2">
                      <ListenExplanationButton
                        text={msg.content}
                        language={language}
                        compact
                        hideTextBody
                      />
                    </div>
                  )}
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
                Om is thinking...
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 bg-slate-950 p-3">
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
              {quickPrompts.map((prompt) => (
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
                  language === "hi"
                    ? "अपना सवाल यहाँ लिखो..."
                    : language === "hinglish"
                      ? "Apna doubt yahan pucho..."
                      : "Ask your doubt here..."
                }
                className="min-h-[48px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              {micSupported && (
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label="Speak your question"
                  className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition ${
                    isListening
                      ? "border-rose-400 bg-rose-500/20 text-rose-300"
                      : "border-slate-700 bg-slate-900 text-slate-300"
                  }`}
                >
                  {isListening ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </button>
              )}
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
