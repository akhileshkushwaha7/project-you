// ─── Core domain types ──────────────────────────────────────────────
// Every synced entity carries `id`, `updatedAt` and `deleted` (tombstone)
// so the local-first store can merge with Supabase using last-write-wins.

export type ISODate = string; // "2026-12-16"

export interface BaseEntity {
  id: string;
  updatedAt: string; // ISO timestamp
  deleted?: boolean;
}

export type Period = "morning" | "afternoon" | "evening";
export type Priority = "low" | "medium" | "high";
export type Recurrence = "none" | "daily" | "weekdays" | "weekly" | "monthly";

export interface Category extends BaseEntity {
  name: string;
  color: string; // hex
  order: number;
}

export interface Task extends BaseEntity {
  title: string;
  categoryId: string | null;
  tags: string[];
  date: ISODate | null; // first occurrence / due date (null = inbox / someday)
  time: string | null; // "07:30"
  period: Period;
  priority: Priority;
  recurrence: Recurrence;
  /** One-off tasks: single completion flag */
  done: boolean;
  /** Recurring tasks: list of dates completed */
  completedDates: ISODate[];
  /** Recurring tasks: dates skipped / moved away */
  skippedDates: ISODate[];
  isEvent: boolean; // events show as calendar markers
  notes: string;
  goalId: string | null;
}

export interface Habit extends BaseEntity {
  name: string;
  icon: string; // emoji
  color: string;
  /** 0=Sun … 6=Sat. Empty array = every day */
  days: number[];
  archived: boolean;
  order: number;
  categoryId: string | null;
}

export interface HabitLog extends BaseEntity {
  habitId: string;
  date: ISODate;
  done: boolean;
}

export type GoalCategory = "health" | "travel" | "career" | "money" | "personal";

export type GoalMode = "manual" | "habit" | "subtasks";

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal extends BaseEntity {
  title: string;
  category: GoalCategory;
  year: number;
  mode: GoalMode;
  current: number;
  target: number;
  unit: string;
  deadline: ISODate | null;
  habitId: string | null; // mode === "habit" → counts habit check-ins this year
  subtasks: SubTask[];
  icon: string;
}

export interface Note extends BaseEntity {
  title: string;
  body: string;
  date: ISODate | null;
  goalId: string | null;
  taskId: string | null;
  pinned: boolean;
  createdAt: string;
}

export interface EnergyLog extends BaseEntity {
  // id === date
  date: ISODate;
  value: number; // 0-100
}

export interface Collections {
  categories: Record<string, Category>;
  tasks: Record<string, Task>;
  habits: Record<string, Habit>;
  habitLogs: Record<string, HabitLog>;
  goals: Record<string, Goal>;
  notes: Record<string, Note>;
  energy: Record<string, EnergyLog>;
}

export type CollectionName = keyof Collections;

export const COLLECTIONS: CollectionName[] = [
  "categories",
  "tasks",
  "habits",
  "habitLogs",
  "goals",
  "notes",
  "energy",
];
