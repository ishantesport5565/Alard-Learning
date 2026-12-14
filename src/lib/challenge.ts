import { getLocalizedTopicContent } from "@/lib/localize";
import type { GameArenaItem } from "@/components/GameArena";
import type {
  GameQuestionItem,
  LanguageCode,
  QuestionItem,
} from "@/types/question";

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicOrder<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = hashSeed(seedStr);
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Extracts the main exam question into an interactive Challenge MCQ when it follows
 * the standard `a) ... b) ... c) ... d) ...` format with `Correct Option: x)`.
 */
function buildExamChallengeItem(
  question: QuestionItem,
  language: LanguageCode
): GameQuestionItem | null {
  const localized = getLocalizedTopicContent(question, language);
  const answerMatch = question.exam_answer.match(
    /Correct Option:\s*([a-d])\)/i
  );
  if (!answerMatch) return null;

  const lines = question.question.split(/\r?\n/);
  const optAIdx = lines.findIndex((l) => /^\s*a\)\s+/i.test(l));
  if (optAIdx === -1) return null;

  const prompt = lines.slice(0, optAIdx).join("\n").trim();
  const options: string[] = [];
  for (const letter of ["a", "b", "c", "d"]) {
    const line = lines.find((l) =>
      new RegExp(`^\\s*${letter}\\)\\s+`, "i").test(l)
    );
    if (!line) return null;
    options.push(line.replace(/^\s*[a-d]\)\s+/i, "").trim());
  }

  const answerIndex = answerMatch[1].toLowerCase().charCodeAt(0) - 97;
  if (answerIndex < 0 || answerIndex > 3 || !prompt) return null;

  return {
    id: `${question.id}-exam-challenge`,
    type: "mcq",
    prompt: `[Exam Challenge] ${prompt}`,
    options,
    answer_index: answerIndex,
    explanation: localized.exam_answer,
  };
}

/**
 * Builds a distinct, harder set of Challenge questions for a topic:
 * 1. Never reuses any `game_questions` item shown in Practice on the same topic.
 * 2. Includes the topic's own Exam Question (when MCQ) as a higher-stakes prompt.
 * 3. Adds harder cross-topic questions (preferring MCQ / Fill-in-Blank / Match over True/False)
 *    from the same section/chapter so Challenge genuinely tests mastery.
 */
export function buildChallengeItems(
  question: QuestionItem,
  chapterQuestions: QuestionItem[],
  language: LanguageCode
): GameArenaItem[] {
  const items: GameArenaItem[] = [];

  const examItem = buildExamChallengeItem(question, language);
  if (examItem) {
    items.push({
      topicId: question.id,
      topicTitle: `${question.topic} (Exam Q)`,
      item: examItem,
    });
  }

  const others = chapterQuestions.filter((q) => q.id !== question.id);
  const sameSection = others.filter((q) => q.section === question.section);
  const otherSection = others.filter((q) => q.section !== question.section);

  const orderedPool = [
    ...deterministicOrder(sameSection, `${question.id}-sec`),
    ...deterministicOrder(otherSection, `${question.id}-ch`),
  ];

  // Prefer harder formats (mcq, fill_blank, match) before true_false
  const difficultyRank = (t: GameQuestionItem["type"]) =>
    t === "fill_blank" ? 0 : t === "match" ? 1 : t === "mcq" ? 2 : 3;

  const candidateItems: GameArenaItem[] = [];
  for (const peer of orderedPool) {
    const peerLocalized = getLocalizedTopicContent(peer, language);
    const sorted = [...peer.game_questions].sort(
      (a, b) => difficultyRank(a.type) - difficultyRank(b.type)
    );
    for (const gq of sorted) {
      candidateItems.push({
        topicId: peer.id,
        topicTitle: peer.topic,
        item: {
          ...gq,
          id: `${peer.id}-${gq.id}`,
          explanation: peerLocalized.game_explanations?.[gq.id] || gq.explanation,
        },
      });
    }
  }

  // Pick up to 4 total Challenge items (never duplicating Practice items from `question`)
  const targetCount = 4;
  for (const cand of candidateItems) {
    if (items.length >= targetCount) break;
    items.push(cand);
  }

  return items;
}
