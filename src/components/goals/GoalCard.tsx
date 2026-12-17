"use client";

import { useState } from "react";
import { differenceInCalendarDays, format } from "date-fns";
import { ChevronDown, Minus, Pencil, Plus, Link2 } from "lucide-react";
import type { Goal } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useNotes, useTasks } from "@/lib/hooks";
import { fromISO } from "@/lib/dates";
import { goalProgress } from "@/lib/selectors";
import { useUI } from "@/lib/ui";
import { Card, Checkbox, IconButton, ProgressBar, cx } from "../ui";
import { GOAL_CATEGORIES } from "./goalMeta";

export function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
  const logs = useStore((s) => s.habitLogs);
  const habit = useStore((s) => (goal.habitId ? s.habits[goal.habitId] : null));
  const { toggleSubtask, patch } = useStore.getState();
  const openNote = useUI((s) => s.openNote);
  const notes = useNotes().filter((n) => n.goalId === goal.id);
  const linkedTasks = useTasks().filter((t) => t.goalId === goal.id);
  const [open, setOpen] = useState(false);
  const meta = GOAL_CATEGORIES[goal.category];
  const p = goalProgress(goal, logs);
  const daysLeft = goal.deadline ? differenceInCalendarDays(fromISO(goal.deadline), new Date()) : null;
  const complete = p.pct >= 100;
  const fmt = (n: number) => (goal.unit === "$" ? `$${n.toLocaleString()}` : n.toLocaleString());

  return (
    <Card className={cx("p-0 transition", complete && "ring-1 ring-emerald-400/20")} as="div">
      <div id={goal.id} className="scroll-mt-24 p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: `${meta.color}1a` }}>
            {goal.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[15px] font-semibold leading-snug text-ink-100">{goal.title}</h3>
              <IconButton onClick={onEdit} aria-label="Edit goal" className="-mr-2 -mt-1.5 h-8 w-8">
                <Pencil size={14} />
              </IconButton>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
              {goal.mode === "subtasks" ? (
                <span>
                  {p.current}/{p.target} steps
                </span>
              ) : (
                <span className="tabular-nums">
                  <span className="text-ink-100">{fmt(p.current)}</span> / {fmt(p.target)} {goal.unit !== "$" && goal.unit}
                </span>
              )}
              {goal.deadline && (
                <span className={cx(daysLeft !== null && daysLeft < 14 && !complete && "text-orange-300")}>
                  {complete ? "Done 🎉" : daysLeft! < 0 ? `Past ${format(fromISO(goal.deadline), "d MMM")}` : `${daysLeft}d left · ${format(fromISO(goal.deadline), "d MMM")}`}
                </span>
              )}
              {habit && (
                <span className="inline-flex items-center gap-1">
                  <Link2 size={11} /> {habit.icon} {habit.name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <ProgressBar pct={p.pct} color={meta.color} height={8} />
          <span className="w-10 text-right text-sm font-semibold tabular-nums" style={{ color: meta.color }}>
            {p.pct}%
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          {goal.mode === "manual" ? (
            <div className="flex items-center gap-1">
              <IconButton aria-label="Decrease" className="h-8 w-8 bg-white/[0.04]" onClick={() => patch("goals", goal.id, { current: Math.max(0, goal.current - 1) })}>
                <Minus size={14} />
              </IconButton>
              <IconButton aria-label="Increase" className="h-8 w-8 bg-white/[0.04]" onClick={() => patch("goals", goal.id, { current: goal.current + 1 })}>
                <Plus size={14} />
              </IconButton>
            </div>
          ) : (
            <span />
          )}
          {(goal.subtasks.length > 0 || notes.length > 0 || linkedTasks.length > 0) && (
            <button onClick={() => setOpen(!open)} className="flex items-center gap-1 text-xs text-ink-400 transition hover:text-ink-100">
              {goal.subtasks.length > 0 && `${goal.subtasks.filter((s) => s.done).length}/${goal.subtasks.length} sub-tasks`}
              {goal.subtasks.length === 0 && "Details"}
              <ChevronDown size={14} className={cx("transition-transform", open && "rotate-180")} />
            </button>
          )}
        </div>

        {open && (
          <div className="mt-3 animate-fade-up space-y-3 border-t border-white/[0.05] pt-3">
            {goal.subtasks.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 text-sm">
                <Checkbox checked={s.done} onChange={() => toggleSubtask(goal.id, s.id)} color={meta.color} size={18} />
                <span className={cx(s.done ? "text-ink-400 line-through" : "text-ink-100")}>{s.title}</span>
              </label>
            ))}
            {linkedTasks.length > 0 && (
              <div className="text-xs text-ink-400">
                Linked tasks: {linkedTasks.map((t) => t.title).join(" · ")}
              </div>
            )}
            {notes.map((n) => (
              <button key={n.id} onClick={() => openNote(n.id)} className="block w-full rounded-xl bg-white/[0.03] px-3 py-2 text-left text-xs hover:bg-white/[0.05]">
                <span className="text-ink-100">📝 {n.title}</span>
                <span className="line-clamp-1 text-ink-400">{n.body}</span>
              </button>
            ))}
            <button onClick={() => openNote(null, { goalId: goal.id })} className="text-xs text-ink-400 hover:text-accent">
              + Add note to this goal
            </button>
          </div>
        )}
      </div>
    </Card>
  );
}
