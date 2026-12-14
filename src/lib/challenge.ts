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

function normalizePromptKey(prompt: string): string {
  return prompt
    .replace(/^\[(Exam Challenge|Boss Exam|Boss Synthesis)\]\s*/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function difficultyRank(t: GameQuestionItem["type"]): number {
  return t === "fill_blank" ? 0 : t === "match" ? 1 : t === "mcq" ? 2 : 3;
}

/**
 * Extracts the main exam question into an interactive MCQ when it follows
 * the standard `a) ... b) ... c) ... d) ...` format with `Correct Option: x)`.
 */
function buildExamItem(
  question: QuestionItem,
  language: LanguageCode,
  tagPrefix: "Exam Challenge" | "Boss Exam"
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
    id: `${question.id}-${tagPrefix === "Boss Exam" ? "boss-exam" : "exam-challenge"}`,
    type: "mcq",
    prompt: `[${tagPrefix}] ${prompt}`,
    options,
    answer_index: answerIndex,
    explanation: localized.exam_answer,
  };
}

function buildBossSynthesisMatch(
  question: QuestionItem,
  peers: QuestionItem[],
  language: LanguageCode
): GameArenaItem | null {
  const pairSource = [question, ...peers];
  const pairs: { left: string; right: string }[] = [];
  const usedLeft = new Set<string>();
  const usedRight = new Set<string>();

  for (const q of pairSource) {
    if (pairs.length >= 3) break;
    const loc = getLocalizedTopicContent(q, language);
    const left = q.topic.trim().slice(0, 48);
    const rightRaw = loc.key_points[0] || loc.simple_explanation;
    const right = rightRaw.replace(/\s+/g, " ").trim().slice(0, 74);
    if (!left || !right) continue;
    if (usedLeft.has(left.toLowerCase()) || usedRight.has(right.toLowerCase())) {
      continue;
    }
    usedLeft.add(left.toLowerCase());
    usedRight.add(right.toLowerCase());
    pairs.push({ left, right });
  }

  if (pairs.length < 3) return null;

  const prompt =
    language === "hi"
      ? "[Boss Synthesis] इस चैप्टर के सही नियम से हर टॉपिक को मिलाएं:"
      : language === "hinglish"
        ? "[Boss Synthesis] Chapter ke har topic ko uske sahi core rule se match karo:"
        : "[Boss Synthesis] Match each chapter topic to its exact core rule:";

  const explanation = pairs
    .map((p) => `${p.left} -> ${p.right}`)
    .join(" | ");

  return {
    topicId: question.id,
    topicTitle: `${question.chapter} · Synthesis`,
    item: {
      id: `${question.id}-boss-synthesis`,
      type: "match",
      prompt,
      pairs,
      explanation,
    },
  };
}

/**
 * Builds a distinct, harder set of Challenge questions for a topic:
 * 1. Never reuses any `game_questions` item shown in Practice on the same topic.
 * 2. Includes the topic's own Exam Question (when MCQ) as a higher-stakes prompt.
 * 3. Adds harder cross-topic questions (fill_blank, match, mcq) from the chapter.
 */
export function buildChallengeItems(
  question: QuestionItem,
  chapterQuestions: QuestionItem[],
  language: LanguageCode
): GameArenaItem[] {
  const items: GameArenaItem[] = [];

  const examItem = buildExamItem(question, language, "Exam Challenge");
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
          explanation:
            peerLocalized.game_explanations?.[gq.id] || gq.explanation,
        },
      });
    }
  }

  const targetCount = 4;
  for (const cand of candidateItems) {
    if (items.length >= targetCount) break;
    items.push(cand);
  }

  return items;
}

/**
 * Builds an escalated Boss Fight deck (6 harder questions) with zero overlap
 * with Practice or Challenge items on the same topic.
 * Prioritizes:
 * 1. Cross-chapter Boss Synthesis match puzzle
 * 2. Full university Exam MCQ questions from distinct peer topics in the chapter
 * 3. Hint-free Fill-in-Blank, Match, and hard MCQ items unused in Challenge
 */
export function buildBossItems(
  question: QuestionItem,
  chapterQuestions: QuestionItem[],
  challengeItems: GameArenaItem[],
  language: LanguageCode
): GameArenaItem[] {
  const usedIds = new Set<string>();
  const usedPrompts = new Set<string>();

  // Block all Practice items on this topic
  for (const gq of question.game_questions) {
    usedIds.add(gq.id);
    usedIds.add(`${question.id}-${gq.id}`);
    usedPrompts.add(normalizePromptKey(gq.prompt));
  }

  // Block all Challenge items already picked for this topic
  for (const ch of challengeItems) {
    usedIds.add(ch.item.id);
    usedPrompts.add(normalizePromptKey(ch.item.prompt));
  }

  const items: GameArenaItem[] = [];
  const tryPush = (candidate: GameArenaItem | null): boolean => {
    if (!candidate) return false;
    const normPrompt = normalizePromptKey(candidate.item.prompt);
    if (usedIds.has(candidate.item.id) || usedPrompts.has(normPrompt)) {
      return false;
    }
    usedIds.add(candidate.item.id);
    usedPrompts.add(normPrompt);
    items.push(candidate);
    return true;
  };

  const peers = deterministicOrder(
    chapterQuestions.filter((q) => q.id !== question.id),
    `${question.id}-boss-pool`
  );

  // 1. Add a cross-chapter Boss Synthesis Match puzzle
  tryPush(buildBossSynthesisMatch(question, peers, language));

  // 2. Add up to 2 full Exam MCQs from peer topics in the chapter
  let peerExamCount = 0;
  for (const peer of peers) {
    if (peerExamCount >= 2) break;
    const examMcq = buildExamItem(peer, language, "Boss Exam");
    if (
      examMcq &&
      tryPush({
        topicId: peer.id,
        topicTitle: `${peer.topic} (Exam Boss)`,
        item: examMcq,
      })
    ) {
      peerExamCount += 1;
    }
  }

  // 3. Add hardest unused peer game questions (fill_blank, match, mcq; no hints!)
  const peerCandidates: GameArenaItem[] = [];
  for (const peer of peers) {
    const peerLoc = getLocalizedTopicContent(peer, language);
    const sorted = [...peer.game_questions].sort(
      (a, b) => difficultyRank(a.type) - difficultyRank(b.type)
    );
    for (const gq of sorted) {
      const stripped: GameQuestionItem =
        gq.type === "fill_blank" ? { ...gq, hint: undefined } : { ...gq };
      peerCandidates.push({
        topicId: peer.id,
        topicTitle: peer.topic,
        item: {
          ...stripped,
          id: `${peer.id}-${gq.id}`,
          explanation: peerLoc.game_explanations?.[gq.id] || gq.explanation,
        },
      });
    }
  }

  // Sort globally by difficulty so fill_blank & match always precede true_false
  peerCandidates.sort(
    (a, b) => difficultyRank(a.item.type) - difficultyRank(b.item.type)
  );

  const targetCount = 6;
  for (const cand of peerCandidates) {
    if (items.length >= targetCount) break;
    tryPush(cand);
  }

  return items;
}

/**
 * Builds a genuinely hard Chapter Boss deck (up to 10 items) combining
 * Chapter Synthesis, Exam MCQs, and hardest cross-topic questions.
 */
export function buildChapterBossItems(
  chapterQuestions: QuestionItem[],
  language: LanguageCode = "en"
): GameArenaItem[] {
  const ordered = deterministicOrder(
    chapterQuestions,
    chapterQuestions[0]?.chapter || "chapter-boss"
  );
  const items: GameArenaItem[] = [];
  const usedPrompts = new Set<string>();

  const pushUnique = (entry: GameArenaItem | null) => {
    if (!entry) return;
    const key = normalizePromptKey(entry.item.prompt);
    if (usedPrompts.has(key)) return;
    usedPrompts.add(key);
    items.push(entry);
  };

  if (ordered[0]) {
    pushUnique(buildBossSynthesisMatch(ordered[0], ordered.slice(1), language));
  }

  // Prefer full Exam MCQs first
  for (const q of ordered) {
    if (items.length >= 5) break;
    const exam = buildExamItem(q, language, "Boss Exam");
    if (exam) {
      pushUnique({
        topicId: q.id,
        topicTitle: `${q.section} · ${q.topic}`,
        item: exam,
      });
    }
  }

  // Fill remainder up to 10 with hardest fill_blank / match / mcq across topics
  const hardPool: GameArenaItem[] = [];
  for (const q of ordered) {
    const loc = getLocalizedTopicContent(q, language);
    for (const gq of q.game_questions) {
      const stripped =
        gq.type === "fill_blank" ? { ...gq, hint: undefined } : { ...gq };
      hardPool.push({
        topicId: q.id,
        topicTitle: `${q.section} · ${q.topic}`,
        item: {
          ...stripped,
          id: `${q.id}-cb-${gq.id}`,
          explanation: loc.game_explanations?.[gq.id] || gq.explanation,
        },
      });
    }
  }
  hardPool.sort((a, b) => difficultyRank(a.item.type) - difficultyRank(b.item.type));

  for (const cand of hardPool) {
    if (items.length >= 10) break;
    pushUnique(cand);
  }

  return items;
}
