import type {
  SentenceBoundary,
  WordBoundary,
} from "@/lib/tts/voiceConfig";
import { getLocalizedTopicContent } from "@/lib/localize";
import type {
  LanguageCode,
  QuestionItem,
  VideoCheckpoint,
} from "@/types/question";

export type StoryStageKind =
  | "hook"
  | "concept"
  | "example_one"
  | "example_two"
  | "takeaway";

export type SketchArchetype =
  | "code_io"
  | "variables_memory"
  | "loop_cycle"
  | "branch_decision"
  | "graph_nodes"
  | "tree_hierarchy"
  | "stack_queue"
  | "html_dom"
  | "css_box"
  | "binary_bits"
  | "concept_flow";

export interface SketchHotspot {
  id: string;
  label: string;
  definition: string;
  xPct: number;
  yPct: number;
  revealAtRatio: number;
}

export interface SketchExampleFrame {
  stepNumber: number;
  caption: string;
  badge: string;
  revealAtRatio: number;
}

export interface StoryScene {
  id: string;
  kind: StoryStageKind;
  stageLabel: string;
  headline: string;
  spokenText: string;
  captionText: string;
  keyNodes: string[];
  highlightTerms: string[];
  exampleFrames?: SketchExampleFrame[];
  hotspots: SketchHotspot[];
  cameraPan: { scale: number; tx: number; ty: number };
  startMs: number;
  endMs: number;
}

export interface StoryboardPlan {
  questionId: string;
  title: string;
  archetype: SketchArchetype;
  scenes: StoryScene[];
  fullNarrationScript: string;
  checkpoint: VideoCheckpoint | null;
  estimatedDurationMs: number;
}

function clampSentence(text: string, maxChars = 150): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (clean.length <= maxChars) return ensureSentenceEnd(clean);
  const firstBreak = clean.slice(0, maxChars).search(/[.!?।]\s+[^.!?।]*$/);
  if (firstBreak > 35) {
    return ensureSentenceEnd(clean.slice(0, firstBreak + 1));
  }
  const spaceIdx = clean.lastIndexOf(" ", maxChars);
  return ensureSentenceEnd(clean.slice(0, spaceIdx > 25 ? spaceIdx : maxChars));
}

function ensureSentenceEnd(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (/[.!?।]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

function stripQuestionChoices(raw: string): string {
  return raw
    .split(/\n/)
    .filter((line) => !/^\s*[a-d]\)/i.test(line))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractKeyNodes(question: QuestionItem, extras: string[]): string[] {
  const nodes: string[] = [];
  for (const mb of question.missing_basics ?? []) {
    if (mb.term.trim()) nodes.push(mb.term.trim().slice(0, 26));
  }
  for (const ex of extras) {
    const clean = ex.trim();
    if (clean && !nodes.includes(clean)) {
      nodes.push(clean.slice(0, 28));
    }
  }
  if (nodes.length === 0) {
    nodes.push(question.topic.slice(0, 26), "Core Rule", "Exam Output");
  }
  return nodes.slice(0, 4);
}

/**
 * Detect concept-accurate sketch archetype from subject, chapter, and topic text.
 */
export function detectSketchArchetype(question: QuestionItem): SketchArchetype {
  const haystack =
    `${question.subject} ${question.chapter} ${question.section} ${question.topic} ${question.question}`.toLowerCase();

  if (/\b(css|box model|margin|padding|flexbox|grid|selector|color|border)\b/.test(haystack)) {
    return "css_box";
  }
  if (/\b(html|tag|dom|semantic|form|input|table|anchor|link|head|body)\b/.test(haystack)) {
    return "html_dom";
  }
  if (/\b(graph|adjacency|bfs|dfs|dijkstra|edge|vertex|vertices)\b/.test(haystack)) {
    return "graph_nodes";
  }
  if (/\b(tree|binary tree|bst|avl|heap|root|leaf|traversal)\b/.test(haystack)) {
    return "tree_hierarchy";
  }
  if (/\b(stack|queue|lifo|fifo|push|pop|enqueue|dequeue|linked list)\b/.test(haystack)) {
    return "stack_queue";
  }
  if (/\b(binary|hex|octal|decimal|two'?s complement|bit|byte|number system|base )\b/.test(haystack)) {
    return "binary_bits";
  }
  if (/\b(loop|for |while|iterate|iteration|recursion|range\()\b/.test(haystack)) {
    return "loop_cycle";
  }
  if (/\b(if|else|elif|conditional|boolean|operator|and|or|switch)\b/.test(haystack)) {
    return "branch_decision";
  }
  if (/\b(variable|string|str|int|float|list|tuple|dict|set|mutable|memory|pointer|array)\b/.test(haystack)) {
    return "variables_memory";
  }
  if (/\b(print|output|function|def |return|predict the output|code)\b/.test(haystack)) {
    return "code_io";
  }
  return "concept_flow";
}

function buildCheckpointFromQuestion(
  question: QuestionItem,
  language: LanguageCode
): VideoCheckpoint | null {
  const localized = getLocalizedTopicContent(question, language);
  if (localized.checkpoint && localized.checkpoint.options.length >= 2) {
    return localized.checkpoint;
  }

  for (const gq of question.game_questions) {
    if (gq.type === "mcq" && gq.options.length >= 2) {
      return {
        question: gq.prompt,
        options: gq.options.slice(0, 4),
        correct_option: gq.answer_index,
        explanation: localized.game_explanations?.[gq.id] || gq.explanation,
      };
    }
    if (gq.type === "true_false") {
      return {
        question: gq.prompt,
        options:
          language === "hi"
            ? ["सही (True)", "गलत (False)"]
            : ["True", "False"],
        correct_option: gq.answer ? 0 : 1,
        explanation: localized.game_explanations?.[gq.id] || gq.explanation,
      };
    }
  }
  return null;
}

function buildStageLabels(language: LanguageCode): Record<StoryStageKind, string> {
  if (language === "hi") {
    return {
      hook: "1. असली सवाल",
      concept: "2. कॉन्सेप्ट स्केच",
      example_one: "3. असल उदाहरण #1",
      example_two: "4. मज़ेदार उदाहरण #2",
      takeaway: "5. मुख्य निचोड़",
    };
  }
  if (language === "hinglish") {
    return {
      hook: "1. Relatable Hook",
      concept: "2. Concept Sketch",
      example_one: "3. Real Example #1",
      example_two: "4. Practical Analogy #2",
      takeaway: "5. Key Takeaway",
    };
  }
  return {
    hook: "1. Hook & Problem",
    concept: "2. Core Sketch",
    example_one: "3. Real Example #1",
    example_two: "4. Relatable Example #2",
    takeaway: "5. Key Takeaway",
  };
}

function splitToExampleFrames(
  exampleText: string,
  badgePrefix: string
): SketchExampleFrame[] {
  const clean = exampleText.replace(/\s+/g, " ").trim();
  const clauses = clean
    .split(/(?:,|—|;|\.|->|:|इसलिए|क्योंकि|तो|and|so|then)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 4);

  if (clauses.length >= 3) {
    return [
      {
        stepNumber: 1,
        badge: `${badgePrefix} · Setup`,
        caption: clauses[0].slice(0, 62),
        revealAtRatio: 0.08,
      },
      {
        stepNumber: 2,
        badge: `${badgePrefix} · Action`,
        caption: clauses[1].slice(0, 62),
        revealAtRatio: 0.38,
      },
      {
        stepNumber: 3,
        badge: `${badgePrefix} · Result`,
        caption: clauses.slice(2).join(" ").slice(0, 66),
        revealAtRatio: 0.68,
      },
    ];
  }

  const mid = Math.max(12, Math.floor(clean.length / 2));
  const cut = clean.indexOf(" ", mid);
  const partA = cut > 0 ? clean.slice(0, cut) : clean;
  const partB = cut > 0 ? clean.slice(cut + 1) : "Result matches exam rule";

  return [
    {
      stepNumber: 1,
      badge: `${badgePrefix} · Input`,
      caption: partA.slice(0, 64),
      revealAtRatio: 0.12,
    },
    {
      stepNumber: 2,
      badge: `${badgePrefix} · Outcome`,
      caption: partB.slice(0, 64),
      revealAtRatio: 0.55,
    },
  ];
}

/**
 * Build a complete 5-scene Story Mode sketch storyboard for ANY topic in the question bank.
 */
export function buildStoryboard(
  question: QuestionItem,
  language: LanguageCode
): StoryboardPlan {
  const localized = getLocalizedTopicContent(question, language);
  const archetype = detectSketchArchetype(question);
  const stageLabels = buildStageLabels(language);

  const cleanPrompt = clampSentence(stripQuestionChoices(question.question), 110);
  const simpleText = clampSentence(localized.simple_explanation, 155);
  const realExampleText = clampSentence(localized.real_life_example, 140);
  const funnyExampleText = clampSentence(localized.funny_example, 140);
  const takeawayText = clampSentence(
    localized.key_points.slice(0, 2).join(" "),
    145
  );

  const hookSpoken =
    language === "hi"
      ? `अच्छा, इस सवाल को देखो: ${question.topic}। ${cleanPrompt}`
      : language === "hinglish"
        ? `Dekho ek interesting problem: ${question.topic}. ${cleanPrompt}`
        : `Okay, look at this quick problem on ${question.topic}. ${cleanPrompt}`;

  const conceptSpoken =
    language === "hi"
      ? `सिंपल भाषा में समझो: ${simpleText}`
      : language === "hinglish"
        ? `Simple logic samjho: ${simpleText}`
        : `Here is the core idea: ${simpleText}`;

  const exampleOneSpoken =
    language === "hi"
      ? `असल ज़िंदगी का एक उदाहरण लो। ${realExampleText}`
      : language === "hinglish"
        ? `Real life example dekho. ${realExampleText}`
        : `Picture this real-world example. ${realExampleText}`;

  const exampleTwoSpoken =
    language === "hi"
      ? `एक और मज़ेदार तरीका याद रखने का: ${funnyExampleText}`
      : language === "hinglish"
        ? `Aur ek relatable example dekho: ${funnyExampleText}`
        : `Here is a second relatable way to lock it in: ${funnyExampleText}`;

  const takeawaySpoken =
    language === "hi"
      ? `तो main बात यह है: ${takeawayText} समझ आया?`
      : language === "hinglish"
        ? `Toh key takeaway yeh hai: ${takeawayText} Samajh aaya?`
        : `So here is the key takeaway for your exam: ${takeawayText} Easy, right?`;

  const hotspots: SketchHotspot[] = [];
  if (localized.missing_basics[0]) {
    hotspots.push({
      id: "hs-1",
      label: localized.missing_basics[0].term.slice(0, 24),
      definition: localized.missing_basics[0].explanation,
      xPct: 24,
      yPct: 74,
      revealAtRatio: 0.25,
    });
  }
  if (localized.missing_basics[1]) {
    hotspots.push({
      id: "hs-2",
      label: localized.missing_basics[1].term.slice(0, 24),
      definition: localized.missing_basics[1].explanation,
      xPct: 72,
      yPct: 74,
      revealAtRatio: 0.55,
    });
  } else if (localized.key_points[0]) {
    hotspots.push({
      id: "hs-kp1",
      label:
        language === "hi"
          ? "ज़रूरी टिप"
          : language === "hinglish"
            ? "Exam Tip"
            : "Key Rule",
      definition: localized.key_points[0],
      xPct: 72,
      yPct: 74,
      revealAtRatio: 0.45,
    });
  }

  const keyNodes = extractKeyNodes(question, localized.key_points);
  const terms = [
    ...keyNodes,
    ...localized.missing_basics.map((m) => m.term),
  ].filter(Boolean);

  const rawScenes: Omit<StoryScene, "startMs" | "endMs">[] = [
    {
      id: "scene-hook",
      kind: "hook",
      stageLabel: stageLabels.hook,
      headline: question.topic,
      spokenText: hookSpoken,
      captionText: hookSpoken,
      keyNodes,
      highlightTerms: terms,
      hotspots: hotspots.slice(0, 1),
      cameraPan: { scale: 1.02, tx: -1.5, ty: -1 },
    },
    {
      id: "scene-concept",
      kind: "concept",
      stageLabel: stageLabels.concept,
      headline:
        localized.missing_basics[0]?.term || question.section || question.topic,
      spokenText: conceptSpoken,
      captionText: simpleText,
      keyNodes,
      highlightTerms: terms,
      hotspots,
      cameraPan: { scale: 1.05, tx: 1.5, ty: 0.5 },
    },
    {
      id: "scene-ex1",
      kind: "example_one",
      stageLabel: stageLabels.example_one,
      headline:
        language === "hi"
          ? "असल ज़िंदगी में इस्तेमाल"
          : language === "hinglish"
            ? "Practical Example 1"
            : "Practical Example 1",
      spokenText: exampleOneSpoken,
      captionText: realExampleText,
      keyNodes,
      highlightTerms: terms,
      exampleFrames: splitToExampleFrames(realExampleText, "Ex 1"),
      hotspots: hotspots.slice(0, 1),
      cameraPan: { scale: 1.04, tx: -1, ty: 1.5 },
    },
    {
      id: "scene-ex2",
      kind: "example_two",
      stageLabel: stageLabels.example_two,
      headline:
        language === "hi"
          ? "मज़ेदार याद रखने वाला उदाहरण"
          : language === "hinglish"
            ? "Relatable Example 2"
            : "Relatable Example 2",
      spokenText: exampleTwoSpoken,
      captionText: funnyExampleText,
      keyNodes,
      highlightTerms: terms,
      exampleFrames: splitToExampleFrames(funnyExampleText, "Ex 2"),
      hotspots: hotspots.slice(-1),
      cameraPan: { scale: 1.04, tx: 1.5, ty: -1.5 },
    },
    {
      id: "scene-takeaway",
      kind: "takeaway",
      stageLabel: stageLabels.takeaway,
      headline:
        language === "hi"
          ? "एग्ज़ाम में यही काम आएगा"
          : language === "hinglish"
            ? "Exam Takeaway"
            : "Exam Takeaway",
      spokenText: takeawaySpoken,
      captionText: takeawayText,
      keyNodes,
      highlightTerms: terms,
      hotspots,
      cameraPan: { scale: 1.01, tx: 0, ty: 0 },
    },
  ];

  // Initial proportional millisecond timeline before exact TTS boundaries arrive
  const charCounts = rawScenes.map((s) => Math.max(20, s.spokenText.length));
  const totalChars = charCounts.reduce((a, b) => a + b, 0);
  const estimatedDurationMs = Math.max(22000, Math.round(totalChars * 68));

  let cursor = 0;
  const scenes: StoryScene[] = rawScenes.map((scene, idx) => {
    const sliceMs = Math.round((charCounts[idx] / totalChars) * estimatedDurationMs);
    const startMs = cursor;
    const endMs =
      idx === rawScenes.length - 1 ? estimatedDurationMs : cursor + sliceMs;
    cursor = endMs;
    return { ...scene, startMs, endMs };
  });

  const fullNarrationScript = scenes.map((s) => s.spokenText).join(" ");

  return {
    questionId: question.id,
    title: question.video_title || question.topic,
    archetype,
    scenes,
    fullNarrationScript,
    checkpoint: buildCheckpointFromQuestion(question, language),
    estimatedDurationMs,
  };
}

/**
 * Align storyboard scene startMs/endMs directly to millisecond TTS SentenceBoundary
 * and WordBoundary timestamps from the active voice track.
 */
export function alignStoryboardWithBoundaries(
  plan: StoryboardPlan,
  sentenceBoundaries: SentenceBoundary[],
  wordBoundaries: WordBoundary[],
  totalAudioMs: number
): StoryboardPlan {
  const durationMs = Math.max(
    totalAudioMs,
    wordBoundaries[wordBoundaries.length - 1]
      ? wordBoundaries[wordBoundaries.length - 1].offsetMs +
          wordBoundaries[wordBoundaries.length - 1].durationMs
      : 0,
    sentenceBoundaries[sentenceBoundaries.length - 1]
      ? sentenceBoundaries[sentenceBoundaries.length - 1].offsetMs +
          sentenceBoundaries[sentenceBoundaries.length - 1].durationMs
      : 0,
    plan.estimatedDurationMs
  );

  if (sentenceBoundaries.length === 0 && wordBoundaries.length === 0) {
    // Re-scale proportionally to true audio duration
    const scale = durationMs / Math.max(1, plan.estimatedDurationMs);
    return {
      ...plan,
      estimatedDurationMs: durationMs,
      scenes: plan.scenes.map((s, idx) => ({
        ...s,
        startMs: Math.round(s.startMs * scale),
        endMs:
          idx === plan.scenes.length - 1
            ? durationMs
            : Math.round(s.endMs * scale),
      })),
    };
  }

  // Count sentences per scene to map real sentence boundaries cleanly
  const sceneSentCounts = plan.scenes.map((s) => {
    const parts = s.spokenText.match(/[^.!?।]+[.!?।]*/g);
    return Math.max(1, parts ? parts.length : 1);
  });

  if (sentenceBoundaries.length >= plan.scenes.length) {
    const totalExpectedSents = sceneSentCounts.reduce((a, b) => a + b, 0);
    let sentCursor = 0;
    const alignedScenes: StoryScene[] = [];

    for (let i = 0; i < plan.scenes.length; i++) {
      const scene = plan.scenes[i];
      const share = Math.max(
        1,
        Math.round((sceneSentCounts[i] / totalExpectedSents) * sentenceBoundaries.length)
      );
      const startIdx = Math.min(sentCursor, sentenceBoundaries.length - 1);
      const endIdx =
        i === plan.scenes.length - 1
          ? sentenceBoundaries.length - 1
          : Math.min(sentenceBoundaries.length - 1, startIdx + share - 1);

      const startMs =
        i === 0 ? 0 : alignedScenes[i - 1]?.endMs ?? sentenceBoundaries[startIdx].offsetMs;
      const endMs =
        i === plan.scenes.length - 1
          ? durationMs
          : Math.max(
              startMs + 800,
              sentenceBoundaries[endIdx].offsetMs +
                sentenceBoundaries[endIdx].durationMs
            );

      sentCursor = endIdx + 1;
      alignedScenes.push({ ...scene, startMs, endMs });
    }

    return {
      ...plan,
      estimatedDurationMs: durationMs,
      scenes: alignedScenes,
    };
  }

  // Fallback to word-count proportional mapping against real WordBoundaries
  if (wordBoundaries.length > 0) {
    const sceneWords = plan.scenes.map((s) => s.spokenText.split(/\s+/).length);
    const totalWords = sceneWords.reduce((a, b) => a + b, 0);
    let wCursor = 0;
    const alignedScenes: StoryScene[] = [];

    for (let i = 0; i < plan.scenes.length; i++) {
      const scene = plan.scenes[i];
      const count = Math.max(
        1,
        Math.round((sceneWords[i] / totalWords) * wordBoundaries.length)
      );
      const startIdx = Math.min(wCursor, wordBoundaries.length - 1);
      const endIdx =
        i === plan.scenes.length - 1
          ? wordBoundaries.length - 1
          : Math.min(wordBoundaries.length - 1, startIdx + count - 1);

      const startMs = i === 0 ? 0 : alignedScenes[i - 1].endMs;
      const endMs =
        i === plan.scenes.length - 1
          ? durationMs
          : Math.max(
              startMs + 600,
              wordBoundaries[endIdx].offsetMs + wordBoundaries[endIdx].durationMs
            );

      wCursor = endIdx + 1;
      alignedScenes.push({ ...scene, startMs, endMs });
    }

    return {
      ...plan,
      estimatedDurationMs: durationMs,
      scenes: alignedScenes,
    };
  }

  return plan;
}
