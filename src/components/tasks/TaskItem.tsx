"use client";

import { Flag, Repeat, Sparkles, StickyNote } from "lucide-react";
import type { ISODate, Task } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { fmtTime, isTaskDoneOn } from "@/lib/dates";
import { tagColor, useCategories } from "@/lib/hooks";
import { Checkbox, Chip, cx } from "../ui";

const PRIO_COLOR = { high: "#eb6f92", medium: "#c9a86a", low: "#5d6577" } as const;

export function TaskItem({ task, date, showDate }: { task: Task; date: ISODate; showDate?: boolean }) {
  const toggle = useStore((s) => s.toggleTask);
  const openTask = useUI((s) => s.openTask);
  const { byId } = useCategories();
  const cat = task.categoryId ? byId[task.categoryId] : null;
  const done = isTaskDoneOn(task, date);
  const color = cat?.color ?? "#c9a86a";

  return (
    <div
      onClick={() => openTask(task.id, {}, date)}
      className="group flex cursor-pointer items-start gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-white/[0.03] active:bg-white/[0.05]"
    >
      <div className="pt-0.5">
        <Checkbox checked={done} onChange={() => toggle(task.id, date)} color={color} label={`Complete ${task.title}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className={cx("text-[15px] leading-snug transition-colors", done ? "text-ink-400 line-through decoration-ink-500" : "text-ink-100")}>
          {task.isEvent && <Sparkles size={13} className="mr-1.5 inline -translate-y-px text-accent" />}
          {task.title}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {showDate && task.date && <span className="text-[11px] text-ink-400">{task.date}</span>}
          {task.time && <span className="text-[11px] font-medium tabular-nums text-ink-300">{fmtTime(task.time)}</span>}
          {cat && <Chip color={cat.color}>{cat.name}</Chip>}
          {task.tags.map((t) => (
            <Chip key={t} color={tagColor(t)}>
              #{t}
            </Chip>
          ))}
          {task.recurrence !== "none" && (
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-400">
              <Repeat size={11} /> {task.recurrence}
            </span>
          )}
          {task.notes && <StickyNote size={11} className="text-ink-400" />}
        </div>
      </div>
      {task.priority !== "low" && !done && (
        <Flag size={14} className="mt-1 shrink-0" style={{ color: PRIO_COLOR[task.priority] }} fill={task.priority === "high" ? PRIO_COLOR.high : "none"} aria-label={`${task.priority} priority`} />
      )}
    </div>
  );
}
