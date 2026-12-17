import type { GoalCategory } from "@/lib/types";

export const GOAL_CATEGORIES: Record<GoalCategory, { label: string; color: string; icon: string }> = {
  health: { label: "Health & Fitness", color: "#6fcf97", icon: "💪" },
  travel: { label: "Travel", color: "#56ccf2", icon: "✈️" },
  career: { label: "Career", color: "#7aa2f7", icon: "🚀" },
  money: { label: "Money", color: "#f2c94c", icon: "💰" },
  personal: { label: "Personal", color: "#bb9af7", icon: "🌱" },
};

export const GOAL_ORDER: GoalCategory[] = ["health", "travel", "career", "money", "personal"];
