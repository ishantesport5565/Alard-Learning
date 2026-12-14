"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Search } from "lucide-react";
import { ListenExplanationButton } from "@/components/ListenExplanationButton";
import { LanguageToggle, useLanguage } from "@/lib/language";
import { getLocalizedTopicContent } from "@/lib/localize";
import { VoiceGenderToggle } from "@/lib/settings";
import type { QuestionItem } from "@/types/question";

interface RevisionClientProps {
  subjects: string[];
  questions: QuestionItem[];
}

export function RevisionClient({ subjects, questions }: RevisionClientProps) {
  const { language } = useLanguage();
  const [selectedSubject, setSelectedSubject] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (selectedSubject !== "All" && item.subject !== selectedSubject) {
        return false;
      }
      if (!qLower) return true;
      return (
        item.topic.toLowerCase().includes(qLower) ||
        item.chapter.toLowerCase().includes(qLower) ||
        item.section.toLowerCase().includes(qLower) ||
        item.question.toLowerCase().includes(qLower)
      );
    });
  }, [questions, selectedSubject, query]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-cyan-300 uppercase">
            Quick Cram Mode
          </p>
          <h1 className="text-2xl font-extrabold text-white">Revision Mode</h1>
          <p className="mt-1 text-sm text-slate-400">
            Key points and structured exam answers at a glance.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <VoiceGenderToggle compact />
          <LanguageToggle compact />
        </div>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search topic, chapter, or keyword..."
          className="min-h-[46px] w-full rounded-2xl border border-slate-800 bg-slate-900 pr-4 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {["All", ...subjects].map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSelectedSubject(sub)}
            className={`min-h-[40px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition ${
              selectedSubject === sub
                ? "bg-indigo-500 text-white"
                : "border border-slate-800 bg-slate-900 text-slate-300"
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm text-slate-400">
            No matching revision cards found.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const isOpen = expandedId === q.id;
            const localized = getLocalizedTopicContent(q, language);
            return (
              <article
                key={q.id}
                className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-cyan-300">
                      {q.subject} · {q.chapter} · {q.section}
                    </p>
                    <h2 className="mt-1 text-base font-bold text-white">
                      {q.topic}
                    </h2>
                  </div>
                  <Link
                    href={`/learn/${q.id}`}
                    className="shrink-0 text-xs font-semibold text-indigo-300"
                  >
                    Open →
                  </Link>
                </div>

                <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                  {localized.key_points.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : q.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 text-xs font-semibold text-slate-200"
                >
                  {isOpen ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      <span>Hide Full Exam Answer</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      <span>Show Full Exam Answer</span>
                    </>
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs leading-relaxed text-slate-200">
                    <ListenExplanationButton
                      text={localized.exam_answer}
                      language={language}
                      compact
                      preserveNewlines
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
