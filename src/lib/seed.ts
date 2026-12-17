import { addDays, addYears } from "date-fns";
import type { Category, Collections, Goal, Habit } from "./types";
import { nowStamp, toISO } from "./dates";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Starter plan used on first open: your categories, habits and goals,
 * all at zero — no history, no streaks, no example tasks or notes.
 *
 * IDs are fixed ("habit-gym", "goal-gym-150"…) so every device creates the *same*
 * starter items — file sync then matches them up instead of duplicating them.
 */
export function buildSeed(today = new Date()): Collections {
  const stamp = nowStamp();
  const d = (offset: number) => toISO(addDays(today, offset));
  const year = today.getFullYear();
  const inAYear = toISO(addYears(today, 1));

  // ── Categories ────────────────────────────────────────────
  const cat = (name: string, color: string, order: number): Category => ({ id: `cat-${slug(name)}`, name, color, order, updatedAt: stamp });
  const work = cat("Work", "#7aa2f7", 0);
  const life = cat("Life", "#c9a86a", 1);
  const content = cat("Content", "#bb9af7", 2);
  const health = cat("Health", "#6fcf97", 3);
  const money = cat("Money", "#f2c94c", 4);
  const categories = [work, life, content, health, money];

  // ── Habits ────────────────────────────────────────────────
  let order = 0;
  const habit = (key: string, name: string, icon: string, color: string, days: number[], categoryId: string): Habit => ({
    id: `habit-${key}`,
    name,
    icon,
    color,
    days,
    archived: false,
    order: order++,
    categoryId,
    updatedAt: stamp,
  });
  const gym = habit("gym", "Gym", "🏋️", "#6fcf97", [1, 2, 3, 4, 5], health.id);
  const stretch = habit("stretch", "Stretch", "🧘", "#56ccf2", [], health.id);
  const meditate = habit("meditate", "Meditate", "🌙", "#bb9af7", [], life.id);
  const learn = habit("learn", "Learn & Build", "🛠️", "#7aa2f7", [1, 2, 3, 4, 5], work.id);
  const wake = habit("wake-sleep", "Wake 7am · Sleep by 12", "⏰", "#c9a86a", [], health.id);
  const save = habit("savings", "Move money to savings", "💰", "#f2c94c", [1], money.id);
  const nospend = habit("no-spend", "No-spend day", "🚫", "#eb5757", [], money.id);
  const vitamins = habit("vitamins", "Vitamins", "💊", "#f2994a", [], health.id);
  const calories = habit("calories", "Hit calorie target", "🥗", "#27ae60", [], health.id);
  const habits = [gym, stretch, meditate, learn, wake, save, nospend, vitamins, calories];

  // ── Goals (12-month window starting today) ─────────────────
  const goal = (p: Partial<Goal> & { title: string; category: Goal["category"] }): Goal => ({
    id: `goal-${slug(p.title)}`,
    year,
    mode: "manual",
    current: 0,
    target: 1,
    unit: "",
    deadline: inAYear,
    habitId: null,
    subtasks: [],
    icon: "🎯",
    updatedAt: stamp,
    ...p,
  });
  const st = (title: string) => ({ id: `step-${slug(title)}`, title, done: false });

  const goals = [
    goal({ title: "Gym 150 times", category: "health", mode: "habit", habitId: gym.id, target: 150, unit: "sessions", icon: "🏋️" }),
    goal({
      title: "Run a 10K",
      category: "health",
      mode: "subtasks",
      icon: "🏃",
      deadline: d(120),
      subtasks: [st("Run 3K without stopping"), st("Run 5K under 30 min"), st("Run 7.5K"), st("Sign up for a race"), st("Race day")],
    }),
    goal({ title: "Sleep before midnight", category: "health", mode: "habit", habitId: wake.id, target: 250, unit: "nights", icon: "😴" }),
    goal({
      title: "Trip to Japan",
      category: "travel",
      mode: "subtasks",
      icon: "🗾",
      subtasks: [st("Save trip fund"), st("Book flights"), st("Book ryokan in Kyoto"), st("JR pass"), st("Make itinerary")],
    }),
    goal({
      title: "Weekend in Lisbon",
      category: "travel",
      mode: "subtasks",
      icon: "🇵🇹",
      deadline: d(90),
      subtasks: [st("Pick dates"), st("Book flights"), st("Find a stay in Alfama")],
    }),
    goal({ title: "Publish 24 pieces of content", category: "career", target: 24, unit: "posts", icon: "✍️" }),
    goal({ title: "Emergency fund", category: "money", target: 10000, unit: "$", icon: "🏦" }),
    goal({ title: "Read 20 books", category: "personal", target: 20, unit: "books", icon: "📚" }),
    goal({ title: "Meditate 200 days", category: "personal", mode: "habit", habitId: meditate.id, target: 200, unit: "days", icon: "🌙" }),
  ];

  const byId = <T extends { id: string }>(arr: T[]) => Object.fromEntries(arr.map((x) => [x.id, x])) as Record<string, T>;

  return {
    categories: byId(categories),
    tasks: {},
    habits: byId(habits),
    habitLogs: {},
    goals: byId(goals),
    notes: {},
    energy: {},
  };
}
