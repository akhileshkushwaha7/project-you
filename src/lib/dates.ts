import { format, parseISO, getDay, getDate, differenceInCalendarDays } from "date-fns";
import type { ISODate, Task, Habit, Period } from "./types";

export const toISO = (d: Date): ISODate => format(d, "yyyy-MM-dd");
export const todayISO = (): ISODate => toISO(new Date());
export const fromISO = (s: ISODate) => parseISO(s);

/** "16 December, Wednesday" */
export const bigDate = (s: ISODate) => format(fromISO(s), "d MMMM, EEEE");

export const nowStamp = () => new Date().toISOString();

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

/** Does a (possibly recurring) task occur on the given date? */
export function taskOccursOn(task: Task, date: ISODate): boolean {
  if (task.deleted || !task.date) return false;
  if (task.recurrence === "none") return task.date === date;
  if (date < task.date) return false;
  if (task.skippedDates.includes(date)) return false;
  const d = fromISO(date);
  const start = fromISO(task.date);
  switch (task.recurrence) {
    case "daily":
      return true;
    case "weekdays": {
      const wd = getDay(d);
      return wd >= 1 && wd <= 5;
    }
    case "weekly":
      return differenceInCalendarDays(d, start) % 7 === 0;
    case "monthly":
      return getDate(d) === getDate(start);
    default:
      return false;
  }
}

export function isTaskDoneOn(task: Task, date: ISODate): boolean {
  return task.recurrence === "none" ? task.done : task.completedDates.includes(date);
}

export function habitScheduledOn(habit: Habit, date: ISODate): boolean {
  if (habit.days.length === 0) return true;
  return habit.days.includes(getDay(fromISO(date)));
}

export function periodFromTime(time: string | null): Period {
  if (!time) return "morning";
  const h = parseInt(time.slice(0, 2), 10);
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export function currentPeriod(): Period {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export const WEEKDAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
export const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtTime(t: string | null) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hh}${suffix}` : `${hh}:${String(m).padStart(2, "0")}${suffix}`;
}
