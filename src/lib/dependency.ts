import type { QuestionItem } from "@/types/question";

/**
 * Topologically sorts questions within a chapter/list using `prerequisites`
 * while preserving explicit `order` when dependencies are satisfied.
 */
export function sortQuestionsByDependencies(
  items: QuestionItem[]
): QuestionItem[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: QuestionItem[] = [];

  const baseSorted = [...items].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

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
