import { subDays, startOfWeek, addDays } from "date-fns";
import type { Goal, Habit, HabitLog, ISODate, Task } from "./types";
import { fromISO, habitScheduledOn, isTaskDoneOn, taskOccursOn, toISO } from "./dates";

export function tasksOn(tasks: Task[], date: ISODate) {
  return tasks
    .filter((t) => taskOccursOn(t, date))
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99") || prioRank(b) - prioRank(a));
}

const prioRank = (t: Task) => (t.priority === "high" ? 3 : t.priority === "medium" ? 2 : 1);

export function isHabitDone(logs: Record<string, HabitLog>, habitId: string, date: ISODate) {
  const l = logs[`${habitId}_${date}`];
  return !!l && l.done && !l.deleted;
}

/** Current streak: consecutive scheduled days completed, ending today (today may be pending). */
export function habitStreak(habit: Habit, logs: Record<string, HabitLog>, today: ISODate) {
  let streak = 0;
  let d = fromISO(today);
  // if today isn't done yet, start counting from yesterday
  if (!isHabitDone(logs, habit.id, today)) d = subDays(d, 1);
  for (let i = 0; i < 730; i++) {
    const iso = toISO(d);
    if (habitScheduledOn(habit, iso)) {
      if (isHabitDone(logs, habit.id, iso)) streak++;
      else break;
    }
    d = subDays(d, 1);
  }
  return streak;
}

export function habitBestStreak(habit: Habit, logs: Record<string, HabitLog>, today: ISODate, lookback = 365) {
  let best = 0;
  let cur = 0;
  for (let i = lookback; i >= 0; i--) {
    const iso = toISO(subDays(fromISO(today), i));
    if (!habitScheduledOn(habit, iso)) continue;
    if (isHabitDone(logs, habit.id, iso)) {
      cur++;
      best = Math.max(best, cur);
    } else if (i !== 0) cur = 0;
  }
  return best;
}

/** Completion % over the last N days (scheduled days only). */
export function habitRate(habit: Habit, logs: Record<string, HabitLog>, today: ISODate, days = 30) {
  let sched = 0;
  let done = 0;
  for (let i = 0; i < days; i++) {
    const iso = toISO(subDays(fromISO(today), i));
    if (!habitScheduledOn(habit, iso)) continue;
    sched++;
    if (isHabitDone(logs, habit.id, iso)) done++;
  }
  return sched ? Math.round((done / sched) * 100) : 0;
}

export function weekDates(anchor: ISODate, weekStartsOn: 0 | 1 = 1): ISODate[] {
  const start = startOfWeek(fromISO(anchor), { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => toISO(addDays(start, i)));
}

export function habitsForDay(habits: Habit[], date: ISODate) {
  return habits.filter((h) => !h.archived && habitScheduledOn(h, date)).sort((a, b) => a.order - b.order);
}

/** Habit check-ins inside a goal's window (its start year → its deadline). Drives habit-linked goals automatically. */
export function habitCountForGoal(logs: Record<string, HabitLog>, goal: Goal) {
  if (!goal.habitId) return 0;
  const from = `${goal.year}-01-01`;
  const to = goal.deadline ?? `${goal.year}-12-31`;
  let n = 0;
  for (const l of Object.values(logs)) {
    if (l.habitId === goal.habitId && l.done && !l.deleted && l.date >= from && l.date <= to) n++;
  }
  return n;
}

/** Goals still in play: deadline (or year end) not before 1 January of this year. */
export function isGoalActive(goal: Goal, today: ISODate) {
  return (goal.deadline ?? `${goal.year}-12-31`) >= `${today.slice(0, 4)}-01-01`;
}

export interface GoalProgress {
  current: number;
  target: number;
  pct: number;
}

export function goalProgress(goal: Goal, logs: Record<string, HabitLog>): GoalProgress {
  let current = goal.current;
  let target = goal.target || 1;
  if (goal.mode === "habit" && goal.habitId) current = habitCountForGoal(logs, goal);
  if (goal.mode === "subtasks") {
    current = goal.subtasks.filter((s) => s.done).length;
    target = Math.max(goal.subtasks.length, 1);
  }
  const pct = Math.min(100, Math.round((current / target) * 100));
  return { current, target, pct };
}

export function dayStats(tasks: Task[], date: ISODate) {
  const list = tasksOn(tasks, date);
  const done = list.filter((t) => isTaskDoneOn(t, date)).length;
  return { total: list.length, done, events: list.filter((t) => t.isEvent).length };
}

export function energyMessage(v: number) {
  if (v >= 85) return { title: "Fully charged", line: "Go after the hardest thing first. Today is a build day." };
  if (v >= 65) return { title: "Strong & steady", line: "Plenty in the tank — protect your focus blocks." };
  if (v >= 45) return { title: "Balanced", line: "Pick your top three. Done is better than perfect." };
  if (v >= 25) return { title: "Running low", line: "Be gentle. Small wins, water, a walk outside." };
  return { title: "Recharge day", line: "Rest is part of the project. Do one kind thing for yourself." };
}

export function energyColor(v: number) {
  if (v >= 70) return "#6fcf97";
  if (v >= 45) return "#c9a86a";
  if (v >= 25) return "#f2994a";
  return "#eb5757";
}
