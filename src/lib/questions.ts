import rawBank from "../../data/questions.json";
import { sortQuestionsByDependencies } from "@/lib/dependency";
import { slugify } from "@/lib/slug";
import type { QuestionBankFile, QuestionItem } from "@/types/question";

export { slugify, sortQuestionsByDependencies };

const bank = rawBank as QuestionBankFile;

export function getQuestionBank(): QuestionBankFile {
  return {
    version: bank.version ?? "1.0.0",
    updated_at: bank.updated_at ?? null,
    subjects: Array.isArray(bank.subjects) ? bank.subjects : [],
    questions: Array.isArray(bank.questions) ? bank.questions : [],
  };
}

export function getAllQuestions(): QuestionItem[] {
  return getQuestionBank().questions;
}

export function getQuestionById(id: string): QuestionItem | undefined {
  return getAllQuestions().find((q) => q.id === id);
}

export interface SectionGroup {
  section: string;
  slug: string;
  questions: QuestionItem[];
}

export interface ChapterGroup {
  chapter: string;
  slug: string;
  sections: SectionGroup[];
  questions: QuestionItem[];
}

export interface SubjectGroup {
  subject: string;
  slug: string;
  chapters: ChapterGroup[];
  totalQuestions: number;
}

export function getGroupedSubjects(): SubjectGroup[] {
  const questions = getAllQuestions();
  const subjectMap = new Map<string, Map<string, QuestionItem[]>>();

  for (const q of questions) {
    if (!subjectMap.has(q.subject)) {
      subjectMap.set(q.subject, new Map());
    }
    const chMap = subjectMap.get(q.subject)!;
    if (!chMap.has(q.chapter)) {
      chMap.set(q.chapter, []);
    }
    chMap.get(q.chapter)!.push(q);
  }

  const subjects: SubjectGroup[] = [];
  for (const [subject, chMap] of subjectMap.entries()) {
    const chapters: ChapterGroup[] = [];
    let totalQuestions = 0;

    for (const [chapter, list] of chMap.entries()) {
      const sorted = sortQuestionsByDependencies(list);
      totalQuestions += sorted.length;

      const sectionMap = new Map<string, QuestionItem[]>();
      for (const item of sorted) {
        const secName = item.section || "General";
        if (!sectionMap.has(secName)) {
          sectionMap.set(secName, []);
        }
        sectionMap.get(secName)!.push(item);
      }

      const sections: SectionGroup[] = [];
      for (const [section, secQuestions] of sectionMap.entries()) {
        sections.push({
          section,
          slug: slugify(section),
          questions: secQuestions,
        });
      }

      chapters.push({
        chapter,
        slug: slugify(chapter),
        sections,
        questions: sorted,
      });
    }

    subjects.push({
      subject,
      slug: slugify(subject),
      chapters,
      totalQuestions,
    });
  }

  return subjects;
}

export function getSubjectBySlug(slug: string): SubjectGroup | undefined {
  return getGroupedSubjects().find((s) => s.slug === slug);
}

export function getChapterBySlugs(
  subjectSlug: string,
  chapterSlug: string
): { subject: SubjectGroup; chapter: ChapterGroup } | undefined {
  const subject = getSubjectBySlug(subjectSlug);
  if (!subject) return undefined;
  const chapter = subject.chapters.find((c) => c.slug === chapterSlug);
  if (!chapter) return undefined;
  return { subject, chapter };
}

export function getRecommendedNextTopic(
  questionId: string
): QuestionItem | null {
  const current = getQuestionById(questionId);
  if (!current) return null;
  const subject = getSubjectBySlug(slugify(current.subject));
  if (!subject) return null;
  const flat = subject.chapters.flatMap((c) => c.questions);
  const idx = flat.findIndex((q) => q.id === questionId);
  if (idx === -1 || idx + 1 >= flat.length) return null;
  return flat[idx + 1];
}

export function getPrerequisitesForQuestion(question: QuestionItem): QuestionItem[] {
  const all = getAllQuestions();
  return (question.prerequisites ?? [])
    .map((id) => all.find((q) => q.id === id))
    .filter((q): q is QuestionItem => Boolean(q));
}
