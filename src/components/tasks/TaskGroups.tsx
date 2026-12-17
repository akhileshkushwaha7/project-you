"use client";

import { Plus } from "lucide-react";
import type { ISODate, Period, Task } from "@/lib/types";
import { useUI } from "@/lib/ui";
import { isTaskDoneOn } from "@/lib/dates";
import { TaskItem } from "./TaskItem";

const PERIODS: { key: Period; label: string; icon: string; hint: string }[] = [
  { key: "morning", label: "Morning", icon: "🌅", hint: "Before noon" },
  { key: "afternoon", label: "Afternoon", icon: "☀️", hint: "12 – 5pm" },
  { key: "evening", label: "Evening", icon: "🌙", hint: "After 5pm" },
];

export function TaskGroups({ tasks, date, compact }: { tasks: Task[]; date: ISODate; compact?: boolean }) {
  const openTask = useUI((s) => s.openTask);
  return (
    <div className="space-y-5">
      {PERIODS.map((p) => {
        const list = tasks.filter((t) => t.period === p.key);
        const done = list.filter((t) => isTaskDoneOn(t, date)).length;
        if (compact && list.length === 0) return null;
        return (
          <div key={p.key}>
            <div className="mb-1 flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="text-base">{p.icon}</span>
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-300">{p.label}</span>
                {list.length > 0 && (
                  <span className="text-[11px] tabular-nums text-ink-400">
                    {done}/{list.length}
                  </span>
                )}
              </div>
              <button
                onClick={() => openTask(null, { date, period: p.key })}
                className="grid h-7 w-7 place-items-center rounded-full text-ink-400 transition hover:bg-white/[0.06] hover:text-accent"
                aria-label={`Add ${p.label.toLowerCase()} task`}
              >
                <Plus size={15} />
              </button>
            </div>
            {list.length === 0 ? (
              <button
                onClick={() => openTask(null, { date, period: p.key })}
                className="w-full rounded-2xl border border-dashed border-white/[0.07] px-4 py-3 text-left text-xs text-ink-400 transition hover:border-accent/30 hover:text-ink-200"
              >
                Nothing planned · {p.hint}
              </button>
            ) : (
              <div className="divide-y divide-white/[0.03]">
                {list.map((t) => (
                  <TaskItem key={t.id} task={t} date={date} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
