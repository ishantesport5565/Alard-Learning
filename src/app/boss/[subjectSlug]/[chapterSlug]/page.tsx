import Link from "next/link";
import { BossClient } from "@/components/BossClient";
import { getChapterBySlugs, getGroupedSubjects } from "@/lib/questions";

export function generateStaticParams() {
  const params: Array<{ subjectSlug: string; chapterSlug: string }> = [];
  for (const subject of getGroupedSubjects()) {
    for (const chapter of subject.chapters) {
      params.push({
        subjectSlug: subject.slug,
        chapterSlug: chapter.slug,
      });
    }
  }
  return params;
}

export default async function BossPage({
  params,
}: {
  params: Promise<{ subjectSlug: string; chapterSlug: string }>;
}) {
  const { subjectSlug, chapterSlug } = await params;
  const match = getChapterBySlugs(subjectSlug, chapterSlug);

  if (!match) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
        <p className="text-sm text-slate-300">Chapter Boss not found.</p>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white"
        >
          Go Home
        </Link>
      </div>
    );
  }

  return <BossClient subject={match.subject} chapter={match.chapter} />;
}
