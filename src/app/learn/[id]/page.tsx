import Link from "next/link";
import { LearnClient } from "@/components/LearnClient";
import {
  getAllQuestions,
  getPrerequisitesForQuestion,
  getQuestionById,
  getRecommendedNextTopic,
} from "@/lib/questions";

export function generateStaticParams() {
  return getAllQuestions().map((q) => ({ id: q.id }));
}

export default async function LearnPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const question = getQuestionById(id);

  if (!question) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
        <p className="text-sm text-slate-300">Topic not found.</p>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white"
        >
          Go Home
        </Link>
      </div>
    );
  }

  const prerequisites = getPrerequisitesForQuestion(question);
  const nextTopic = getRecommendedNextTopic(question.id);
  const chapterQuestions = getAllQuestions().filter(
    (q) => q.subject === question.subject && q.chapter === question.chapter
  );

  return (
    <LearnClient
      question={question}
      prerequisites={prerequisites}
      nextTopic={nextTopic}
      chapterQuestions={chapterQuestions}
    />
  );
}
