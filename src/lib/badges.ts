import type { StudentProgress } from "@/types/question";

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: "first_step",
    title: "First Spark",
    description: "Completed your first topic Learn stage",
    icon: "🚀",
  },
  {
    id: "practice_pro",
    title: "Practice Pro",
    description: "Cleared Practice mode on any level",
    icon: "🎯",
  },
  {
    id: "three_star",
    title: "Perfectionist",
    description: "Earned 3 stars on any Challenge level",
    icon: "⭐",
  },
  {
    id: "streak_3",
    title: "3-Day Streak",
    description: "Studied 3 days in a row",
    icon: "🔥",
  },
  {
    id: "boss_slayer",
    title: "World Boss Slayer",
    description: "Defeated a Chapter Boss Level",
    icon: "👑",
  },
  {
    id: "xp_250",
    title: "Rising Scholar",
    description: "Earned 250+ total XP",
    icon: "⚡",
  },
  {
    id: "xp_1000",
    title: "Semester Legend",
    description: "Earned 1000+ total XP",
    icon: "🏆",
  },
];

export function evaluateUnlockedBadges(progress: StudentProgress): string[] {
  const unlocked = new Set(progress.badges);
  const topicEntries = Object.values(progress.topics);

  if (topicEntries.some((t) => t.completedStages.includes("learn"))) {
    unlocked.add("first_step");
  }
  if (topicEntries.some((t) => t.completedStages.includes("practice"))) {
    unlocked.add("practice_pro");
  }
  if (topicEntries.some((t) => t.stars >= 3)) {
    unlocked.add("three_star");
  }
  if (progress.streakDays >= 3) {
    unlocked.add("streak_3");
  }
  if (Object.values(progress.chapterBossBest).some((b) => b.stars >= 1)) {
    unlocked.add("boss_slayer");
  }
  if (progress.xp >= 250) {
    unlocked.add("xp_250");
  }
  if (progress.xp >= 1000) {
    unlocked.add("xp_1000");
  }

  return Array.from(unlocked);
}
