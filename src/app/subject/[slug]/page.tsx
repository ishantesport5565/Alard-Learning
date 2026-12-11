import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectClient } from "@/components/SubjectClient";
import { getGroupedSubjects, getSubjectBySlug } from "@/lib/questions";

export function generateStaticParams() {
  return getGroupedSubjects().map((s) => ({ slug: s.slug }));
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const subject = getSubjectBySlug(slug);

  if (!subject) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
        <p className="text-sm text-slate-300">Subject not found.</p>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white"
        >
          Go Home
        </Link>
      </div>
    );
  }

  return <SubjectClient subject={subject} />;
}
