import { addDays, subDays, getDay } from "date-fns";
import type { Category, Collections, Goal, Habit, HabitLog, Note, Task, EnergyLog } from "./types";
import { nowStamp, toISO, uid } from "./dates";

/**
 * Seed data so the app looks alive on first open.
 * Everything is generated relative to "today" so the demo never looks stale.
 */
export function buildSeed(today = new Date()): Collections {
  const stamp = nowStamp();
  const d = (offset: number) => toISO(addDays(today, offset));
  const year = today.getFullYear();

  // ── Categories ────────────────────────────────────────────
  const cat = (name: string, color: string, order: number): Category => ({
    id: uid(),
    name,
    color,
    order,
    updatedAt: stamp,
  });
  const work = cat("Work", "#7aa2f7", 0);
  const life = cat("Life", "#c9a86a", 1);
  const content = cat("Content", "#bb9af7", 2);
  const health = cat("Health", "#6fcf97", 3);
  const money = cat("Money", "#f2c94c", 4);
  const categories = [work, life, content, health, money];

  // ── Habits ────────────────────────────────────────────────
  let order = 0;
  const habit = (name: string, icon: string, color: string, days: number[] = [], categoryId: string | null = null): Habit => ({
    id: uid(),
    name,
    icon,
    color,
    days,
    archived: false,
    order: order++,
    categoryId,
    updatedAt: stamp,
  });
  const gym = habit("Gym", "🏋️", "#6fcf97", [1, 2, 3, 4, 5], health.id);
  const stretch = habit("Stretch", "🧘", "#56ccf2", [], health.id);
  const meditate = habit("Meditate", "🌙", "#bb9af7", [], life.id);
  const learn = habit("Learn & Build", "🛠️", "#7aa2f7", [1, 2, 3, 4, 5], work.id);
  const wake = habit("Wake 7am · Sleep by 12", "⏰", "#c9a86a", [], health.id);
  const save = habit("Move money to savings", "💰", "#f2c94c", [1], money.id);
  const nospend = habit("No-spend day", "🚫", "#eb5757", [], money.id);
  const vitamins = habit("Vitamins", "💊", "#f2994a", [], health.id);
  const calories = habit("Hit calorie target", "🥗", "#27ae60", [], health.id);
  const habits = [gym, stretch, meditate, learn, wake, save, nospend, vitamins, calories];

  // Past 60 days of believable habit history (deterministic pseudo-random)
  const habitLogs: HabitLog[] = [];
  const rates: Record<string, number> = {
    [gym.id]: 0.78,
    [stretch.id]: 0.65,
    [meditate.id]: 0.7,
    [learn.id]: 0.85,
    [wake.id]: 0.6,
    [save.id]: 0.9,
    [nospend.id]: 0.45,
    [vitamins.id]: 0.88,
    [calories.id]: 0.55,
  };
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 60; i >= 1; i--) {
    const day = subDays(today, i);
    const iso = toISO(day);
    for (const h of habits) {
      if (h.days.length && !h.days.includes(getDay(day))) continue;
      // recent days slightly better → visible streaks
      const boost = i < 8 ? 0.15 : 0;
      if (rand() < rates[h.id] + boost) {
        habitLogs.push({ id: `${h.id}_${iso}`, habitId: h.id, date: iso, done: true, updatedAt: stamp });
      }
    }
  }
  // Today: a couple already done so the ring isn't empty
  for (const h of [vitamins, wake]) {
    const iso = d(0);
    habitLogs.push({ id: `${h.id}_${iso}`, habitId: h.id, date: iso, done: true, updatedAt: stamp });
  }

  // ── Tasks ─────────────────────────────────────────────────
  const task = (p: Partial<Task> & { title: string }): Task => ({
    id: uid(),
    categoryId: null,
    tags: [],
    date: d(0),
    time: null,
    period: "morning",
    priority: "medium",
    recurrence: "none",
    done: false,
    completedDates: [],
    skippedDates: [],
    isEvent: false,
    notes: "",
    goalId: null,
    updatedAt: stamp,
    ...p,
  });

  // ── Goals ─────────────────────────────────────────────────
  const goal = (p: Partial<Goal> & { title: string; category: Goal["category"] }): Goal => ({
    id: uid(),
    year,
    mode: "manual",
    current: 0,
    target: 1,
    unit: "",
    deadline: `${year}-12-31`,
    habitId: null,
    subtasks: [],
    icon: "🎯",
    updatedAt: stamp,
    ...p,
  });
  const st = (title: string, done = false) => ({ id: uid(), title, done });

  const gGym = goal({ title: "Gym 150 times", category: "health", mode: "habit", habitId: gym.id, target: 150, unit: "sessions", icon: "🏋️" });
  const g10k = goal({
    title: "Run a 10K",
    category: "health",
    mode: "subtasks",
    icon: "🏃",
    deadline: d(75),
    subtasks: [st("Run 3K without stopping", true), st("Run 5K under 30 min", true), st("Run 7.5K"), st("Sign up for a race"), st("Race day")],
  });
  const gSleep = goal({ title: "Sleep before midnight", category: "health", mode: "habit", habitId: wake.id, target: 250, unit: "nights", icon: "😴" });
  const gJapan = goal({
    title: "Trip to Japan",
    category: "travel",
    mode: "subtasks",
    icon: "🗾",
    deadline: d(120),
    subtasks: [st("Save trip fund", true), st("Book flights", true), st("Book ryokan in Kyoto"), st("JR pass"), st("Make itinerary")],
  });
  const gLisbon = goal({
    title: "Weekend in Lisbon",
    category: "travel",
    mode: "subtasks",
    icon: "🇵🇹",
    deadline: d(40),
    subtasks: [st("Pick dates", true), st("Book flights"), st("Find a stay in Alfama")],
  });
  const gPromo = goal({
    title: "Lead a flagship project",
    category: "career",
    mode: "subtasks",
    icon: "🚀",
    subtasks: [st("Write proposal", true), st("Get buy-in from leads", true), st("Ship v1"), st("Present results")],
  });
  const gShip = goal({ title: "Publish 24 pieces of content", category: "career", mode: "manual", current: 15, target: 24, unit: "posts", icon: "✍️" });
  const gSave = goal({ title: "Emergency fund", category: "money", mode: "manual", current: 7200, target: 10000, unit: "$", icon: "🏦" });
  const gInvest = goal({ title: "Invest monthly", category: "money", mode: "manual", current: 11, target: 12, unit: "months", icon: "📈" });
  const gRead = goal({ title: "Read 20 books", category: "personal", mode: "manual", current: 14, target: 20, unit: "books", icon: "📚" });
  const gMeditate = goal({ title: "Meditate 200 days", category: "personal", mode: "habit", habitId: meditate.id, target: 200, unit: "days", icon: "🌙" });
  const goals = [gGym, g10k, gSleep, gJapan, gLisbon, gPromo, gShip, gSave, gInvest, gRead, gMeditate];

  const tasks: Task[] = [
    task({ title: "Morning pages + plan the day", categoryId: life.id, time: "07:30", period: "morning", recurrence: "daily", priority: "medium", date: d(-30), completedDates: [d(-1), d(-2), d(-3)] }),
    task({ title: "Deep work: finish product spec", categoryId: work.id, time: "09:00", period: "morning", priority: "high", tags: ["focus"] }),
    task({ title: "Reply to investor email", categoryId: work.id, time: "11:00", period: "morning", priority: "medium", done: true }),
    task({ title: "Gym — upper body", categoryId: health.id, time: "13:00", period: "afternoon", priority: "high", tags: ["training"] }),
    task({ title: "Edit video for Sunday post", categoryId: content.id, time: "15:00", period: "afternoon", priority: "medium", goalId: gShip.id, tags: ["youtube"] }),
    task({ title: "Check budget & log expenses", categoryId: money.id, time: "16:30", period: "afternoon", priority: "low", recurrence: "weekly", date: d(-7) }),
    task({ title: "Dinner with Maya", categoryId: life.id, time: "19:30", period: "evening", priority: "medium", isEvent: true }),
    task({ title: "Read 20 pages", categoryId: life.id, time: "22:00", period: "evening", priority: "low", recurrence: "daily", date: d(-14), goalId: gRead.id }),
    task({ title: "Lay out gym clothes", categoryId: health.id, period: "evening", priority: "low" }),
    // Upcoming
    task({ title: "Team planning", categoryId: work.id, time: "10:00", date: d(1), priority: "high", isEvent: true }),
    task({ title: "Script next video", categoryId: content.id, time: "14:00", period: "afternoon", date: d(1), goalId: gShip.id }),
    task({ title: "Book Lisbon flights", categoryId: life.id, date: d(2), priority: "high", goalId: gLisbon.id }),
    task({ title: "Long run 6K", categoryId: health.id, time: "08:00", date: d(3), goalId: g10k.id }),
    task({ title: "Dentist", categoryId: health.id, time: "15:30", period: "afternoon", date: d(5), isEvent: true }),
    task({ title: "Pay credit card", categoryId: money.id, date: d(8), priority: "high", recurrence: "monthly" }),
    task({ title: "Quarterly review", categoryId: work.id, time: "16:00", period: "afternoon", date: d(12), isEvent: true }),
    task({ title: "Mom's birthday 🎂", categoryId: life.id, date: d(9), isEvent: true, priority: "high", period: "evening" }),
    // Past
    task({ title: "Publish newsletter", categoryId: content.id, date: d(-2), done: true, goalId: gShip.id }),
    task({ title: "Renew passport", categoryId: life.id, date: d(-4), done: true, goalId: gJapan.id }),
    task({ title: "Ship landing page", categoryId: work.id, date: d(-1), done: true }),
    task({ title: "Call the bank", categoryId: money.id, date: d(-1), done: false, priority: "medium" }),
  ];

  // ── Energy ────────────────────────────────────────────────
  const energy: EnergyLog[] = [];
  const energyVals = [62, 70, 55, 80, 74, 66, 85, 58, 72, 77, 68, 81, 64, 73];
  energyVals.forEach((v, i) => {
    const iso = d(-(energyVals.length - i));
    energy.push({ id: iso, date: iso, value: v, updatedAt: stamp });
  });
  energy.push({ id: d(0), date: d(0), value: 72, updatedAt: stamp });

  // ── Notes ─────────────────────────────────────────────────
  const note = (p: Partial<Note> & { title: string; body: string }): Note => ({
    id: uid(),
    date: null,
    goalId: null,
    taskId: null,
    pinned: false,
    createdAt: stamp,
    updatedAt: stamp,
    ...p,
  });
  const notes: Note[] = [
    note({
      title: "Why I'm doing this",
      body: "This year is about building a life I actually enjoy living — not just one that looks good on paper.\n\n• Strong body\n• Calm mind\n• Work I'm proud of\n• Money that buys freedom",
      pinned: true,
    }),
    note({ title: "Japan ideas", body: "Kyoto temples at sunrise, Naoshima art island, onsen in Hakone. Try a kaiseki dinner. Pack light.", goalId: gJapan.id }),
    note({ title: "10K training plan", body: "3 runs/week: one easy, one tempo, one long. Increase long run by 10% each week. Rest is training.", goalId: g10k.id }),
    note({ title: "Today's reflection", body: "Energy felt good after the morning walk. Keep the phone out of the bedroom.", date: d(0) }),
    note({ title: "Video idea backlog", body: "1. A day in my planning system\n2. How I budget without spreadsheets\n3. 30 days of 7am wake-ups", taskId: tasks[4].id }),
    note({ title: "Weekly review", body: "Wins: shipped landing page, 4 gym sessions.\nNext week: protect deep-work mornings.", date: d(-3) }),
  ];

  const byId = <T extends { id: string }>(arr: T[]) => Object.fromEntries(arr.map((x) => [x.id, x])) as Record<string, T>;

  return {
    categories: byId(categories),
    tasks: byId(tasks),
    habits: byId(habits),
    habitLogs: byId(habitLogs),
    goals: byId(goals),
    notes: byId(notes),
    energy: byId(energy),
  };
}
