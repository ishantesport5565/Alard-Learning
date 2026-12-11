import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getAllQuestions } from "@/lib/questions";

export default function RevisionPage() {
  const questions = getAllQuestions();

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold text-cyan-300 uppercase">
          Quick Cram Mode
        </p>
        <h1 className="text-2xl font-extrabold text-white">Revision Mode</h1>
        <p className="mt-1 text-sm text-slate-400">
          Exam answers and 3–5 bullet key points at a glance.
        </p>
      </header>

      {questions.length === 0 ? (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm text-slate-400">
            No revision cards yet. They will appear automatically once{" "}
            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-cyan-300">
              /data/questions.json
            </code>{" "}
            is populated.
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <article
              key={q.id}
              className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cyan-300">
                  {q.subject} · {q.section}
                  {q.marks ? ` · ${q.marks}m` : ""}
                </span>
                <Link
                  href={`/learn/${q.id}`}
                  className="text-xs font-semibold text-indigo-300"
                >
                  Open full topic →
                </Link>
              </div>
              <h2 className="text-base font-bold text-white">{q.question}</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                {q.key_points.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
