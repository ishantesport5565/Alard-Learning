import { evaluateUnlockedBadges } from "@/lib/badges";
import type {
  LanguageCode,
  LevelStage,
  StudentProgress,
  TopicProgress,
} from "@/types/question";

const STORAGE_KEY = "alard_learning_progress_v1";

export function normalizeLanguageCode(raw: unknown): LanguageCode {
  if (raw === "hi" || raw === "hinglish" || raw === "en") return raw;
  return "en";
}

export function getDefaultProgress(): StudentProgress {
  return {
    xp: 0,
    streakDays: 0,
    lastActiveDate: null,
    badges: [],
    lastTopicId: null,
    topics: {},
    chapterBossBest: {},
    videoPositions: {},
    languageMode: "en",
    completedCheckpoints: [],
  };
}

export function loadProgress(): StudentProgress {
  if (typeof window === "undefined") return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress> & {
      languageMode?: string;
    };
    return {
      ...getDefaultProgress(),
      ...parsed,
      topics: parsed.topics ?? {},
      chapterBossBest: parsed.chapterBossBest ?? {},
      videoPositions: parsed.videoPositions ?? {},
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      completedCheckpoints: Array.isArray(parsed.completedCheckpoints)
        ? parsed.completedCheckpoints
        : [],
      languageMode: normalizeLanguageCode(parsed.languageMode),
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: StudentProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function updateDailyStreak(progress: StudentProgress): StudentProgress {
  const today = getTodayIsoDate();
  if (progress.lastActiveDate === today) return progress;

  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const nextStreak =
    progress.lastActiveDate === yesterday ? progress.streakDays + 1 : 1;

  return {
    ...progress,
    streakDays: nextStreak,
    lastActiveDate: today,
  };
}

export function getTopicProgress(
  progress: StudentProgress,
  topicId: string
): TopicProgress {
  return (
    progress.topics[topicId] ?? {
      completedStages: [],
      stars: 0,
      bestScore: 0,
      mistakesCount: 0,
      lastPracticedAt: null,
    }
  );
}

export function isTopicCompleted(
  progress: StudentProgress,
  topicId: string
): boolean {
  const topic = getTopicProgress(progress, topicId);
  return (
    topic.completedStages.includes("learn") &&
    (topic.completedStages.includes("practice") ||
      topic.completedStages.includes("challenge"))
  );
}

export function arePrerequisitesMet(
  progress: StudentProgress,
  prerequisiteIds: string[]
): boolean {
  if (!prerequisiteIds.length) return true;
  return prerequisiteIds.every((id) => isTopicCompleted(progress, id));
}

export function computeStarsFromAccuracy(accuracyPct: number): number {
  if (accuracyPct >= 90) return 3;
  if (accuracyPct >= 65) return 2;
  if (accuracyPct >= 40) return 1;
  return 0;
}

export function markStageComplete(
  topicId: string,
  stage: LevelStage,
  xpEarned = 0,
  starsEarned = 0,
  score = 0,
  mistakes = 0
): StudentProgress {
  let progress = updateDailyStreak(loadProgress());
  const existing = getTopicProgress(progress, topicId);
  const completedStages = existing.completedStages.includes(stage)
    ? existing.completedStages
    : [...existing.completedStages, stage];

  // If the student clears Challenge with 0 mistakes, trim 1 mistake from weak topics
  const adjustedMistakes =
    stage === "challenge" && mistakes === 0
      ? Math.max(0, existing.mistakesCount - 1)
      : existing.mistakesCount + mistakes;

  const updatedTopic: TopicProgress = {
    completedStages,
    stars: Math.max(existing.stars, starsEarned),
    bestScore: Math.max(existing.bestScore, score),
    mistakesCount: adjustedMistakes,
    lastPracticedAt: new Date().toISOString(),
  };

  progress = {
    ...progress,
    xp: progress.xp + xpEarned,
    lastTopicId: topicId,
    topics: {
      ...progress.topics,
      [topicId]: updatedTopic,
    },
  };

  progress.badges = evaluateUnlockedBadges(progress);
  saveProgress(progress);
  return progress;
}

export function recordMistake(topicId: string): StudentProgress {
  let progress = updateDailyStreak(loadProgress());
  const existing = getTopicProgress(progress, topicId);
  progress = {
    ...progress,
    lastTopicId: topicId,
    topics: {
      ...progress.topics,
      [topicId]: {
        ...existing,
        mistakesCount: existing.mistakesCount + 1,
        lastPracticedAt: new Date().toISOString(),
      },
    },
  };
  saveProgress(progress);
  return progress;
}

export function recordBossResult(
  chapterKey: string,
  score: number,
  stars: number,
  xpEarned: number
): StudentProgress {
  let progress = updateDailyStreak(loadProgress());
  const existing = progress.chapterBossBest[chapterKey] ?? {
    stars: 0,
    bestScore: 0,
  };

  progress = {
    ...progress,
    xp: progress.xp + xpEarned,
    chapterBossBest: {
      ...progress.chapterBossBest,
      [chapterKey]: {
        stars: Math.max(existing.stars, stars),
        bestScore: Math.max(existing.bestScore, score),
      },
    },
  };

  progress.badges = evaluateUnlockedBadges(progress);
  saveProgress(progress);
  return progress;
}

export function touchLastTopic(topicId: string): StudentProgress {
  const progress = {
    ...updateDailyStreak(loadProgress()),
    lastTopicId: topicId,
  };
  saveProgress(progress);
  return progress;
}

export function getVideoPosition(topicId: string): number {
  const progress = loadProgress();
  return progress.videoPositions[topicId] ?? 0;
}

export function saveVideoPosition(topicId: string, seconds: number): void {
  const progress = loadProgress();
  const safeSeconds =
    Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  saveProgress({
    ...progress,
    videoPositions: {
      ...progress.videoPositions,
      [topicId]: safeSeconds,
    },
  });
}

export function setLanguageMode(mode: LanguageCode): StudentProgress {
  const progress = {
    ...loadProgress(),
    languageMode: mode,
  };
  saveProgress(progress);
  return progress;
}

export function completeCheckpoint(
  topicId: string,
  xpReward = 15
): { progress: StudentProgress; newlyAwarded: boolean } {
  const current = updateDailyStreak(loadProgress());
  const done = current.completedCheckpoints ?? [];
  if (done.includes(topicId)) {
    return { progress: current, newlyAwarded: false };
  }
  const updated: StudentProgress = {
    ...current,
    xp: current.xp + xpReward,
    completedCheckpoints: [...done, topicId],
  };
  updated.badges = evaluateUnlockedBadges(updated);
  saveProgress(updated);
  return { progress: updated, newlyAwarded: true };
}
