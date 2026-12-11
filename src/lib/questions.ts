import rawBank from "../../data/questions.json";
import type { QuestionBankFile, QuestionItem } from "@/types/question";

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

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

/**
 * Topologically sorts questions within a chapter/list using `prerequisites`
 * while preserving explicit `order` when dependencies are satisfied.
 */
export function sortQuestionsByDependencies(items: QuestionItem[]): QuestionItem[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: QuestionItem[] = [];

  const baseSorted = [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  function visit(item: QuestionItem) {
    if (visited.has(item.id) || visiting.has(item.id)) return;
    visiting.add(item.id);
    for (const prereqId of item.prerequisites ?? []) {
      const prereq = byId.get(prereqId);
      if (prereq) visit(prereq);
    }
    visiting.delete(item.id);
    visited.add(item.id);
    ordered.push(item);
  }

  for (const item of baseSorted) {
    visit(item);
  }

  return ordered;
}

export function getPrerequisitesForQuestion(question: QuestionItem): QuestionItem[] {
  const all = getAllQuestions();
  return (question.prerequisites ?? [])
    .map((id) => all.find((q) => q.id === id))
    .filter((q): q is QuestionItem => Boolean(q));
}
