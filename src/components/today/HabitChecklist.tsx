"use client";

import Link from "next/link";
import { Flame } from "lucide-react";
import type { ISODate } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useHabits } from "@/lib/hooks";
import { habitStreak, habitsForDay, isHabitDone } from "@/lib/selectors";
import { Card, CardTitle, Checkbox, Ring, cx } from "../ui";

export function HabitChecklist({ date }: { date: ISODate }) {
  const habits = useHabits();
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);
  const list = habitsForDay(habits, date);
  const done = list.filter((h) => isHabitDone(logs, h.id, date)).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;

  return (
    <Card>
      <CardTitle
        sub={`${done} of ${list.length} done`}
        action={
          <Ring pct={pct} size={44} stroke={4} color="#6fcf97">
            <span className="text-[11px] font-semibold tabular-nums text-ink-100">{pct}%</span>
          </Ring>
        }
      >
        Today&apos;s Habits
      </CardTitle>
      <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2">
        {list.map((h) => {
          const isDone = isHabitDone(logs, h.id, date);
          const streak = habitStreak(h, logs, date);
          return (
            <button
              key={h.id}
              onClick={() => toggle(h.id, date)}
              className={cx(
                "flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition active:scale-[0.98]",
                isDone ? "border-transparent bg-white/[0.05]" : "border-white/[0.05] hover:bg-white/[0.03]"
              )}
            >
              <span className="text-lg">{h.icon}</span>
              <span className={cx("min-w-0 flex-1 truncate text-sm", isDone ? "text-ink-300" : "text-ink-100")}>{h.name}</span>
              {streak > 1 && (
                <span className="flex items-center gap-0.5 text-[11px] font-medium tabular-nums text-orange-300/90">
                  <Flame size={12} />
                  {streak}
                </span>
              )}
              <Checkbox checked={isDone} onChange={() => toggle(h.id, date)} color={h.color} size={20} label={h.name} />
            </button>
          );
        })}
      </div>
      <Link href="/habits" className="mt-3 block px-1 text-xs text-ink-400 transition hover:text-accent">
        Manage habits →
      </Link>
    </Card>
  );
}
