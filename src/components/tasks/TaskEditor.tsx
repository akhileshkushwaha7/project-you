"use client";

import { useEffect, useState } from "react";
import { addDays, nextMonday } from "date-fns";
import { CalendarArrowUp, Trash2 } from "lucide-react";
import type { Period, Priority, Recurrence, Task } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { fromISO, isTaskDoneOn, periodFromTime, toISO, todayISO } from "@/lib/dates";
import { useCategories, useGoals } from "@/lib/hooks";
import { Button, Checkbox, Chip, Input, Label, Segmented, Sheet } from "../ui";

type Draft = Omit<Task, "id" | "updatedAt" | "deleted">;

const blank = (d: Partial<Task>): Draft => ({
  title: "",
  categoryId: null,
  tags: [],
  date: todayISO(),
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
  ...d,
});

export function TaskEditor() {
  const { open, id, defaults, occurrence } = useUI((s) => s.taskEditor);
  const close = useUI((s) => s.closeTask);
  const existing = useStore((s) => (id ? s.tasks[id] : null));
  const { addTask, patch, remove, rescheduleTask, toggleTask } = useStore.getState();
  const { list: cats } = useCategories();
  const goals = useGoals();

  const [draft, setDraft] = useState<Draft>(blank({}));
  const [tagText, setTagText] = useState("");

  useEffect(() => {
    if (!open) return;
    const d = existing ? { ...existing } : blank(defaults);
    setDraft(d);
    setTagText(d.tags.join(", "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const save = () => {
    if (!draft.title.trim()) return;
    const tags = tagText
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);
    const data = { ...draft, title: draft.title.trim(), tags };
    if (existing) {
      // completion state is changed live via the checkbox — don't overwrite it with the stale draft
      const { done: _d, completedDates: _c, skippedDates: _s, ...rest } = data;
      patch("tasks", existing.id, rest);
    }
    else addTask(data);
    close();
  };

  const occ = occurrence ?? draft.date ?? todayISO();
  const move = (to: string) => {
    if (!existing) return set("date", to);
    rescheduleTask(existing.id, occ, to);
    close();
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title={existing ? "Edit task" : "New task"}
      footer={
        <>
          {existing && (
            <Button
              variant="danger"
              onClick={() => {
                remove("tasks", existing.id);
                close();
              }}
              aria-label="Delete task"
            >
              <Trash2 size={16} />
            </Button>
          )}
          <Button variant="subtle" className="flex-1" onClick={close}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={save} disabled={!draft.title.trim()}>
            {existing ? "Save" : "Add task"}
          </Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="flex items-center gap-3">
          {existing && (
            <Checkbox checked={isTaskDoneOn(existing, occ)} onChange={() => toggleTask(existing.id, occ)} size={26} label="Complete" />
          )}
          <Input autoFocus={!existing} placeholder="What do you want to do?" value={draft.title} onChange={(e) => set("title", e.target.value)} className="text-base" />
        </div>

        <div>
          <Label>Category</Label>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <Chip key={c.id} color={c.color} active={draft.categoryId === c.id} onClick={() => set("categoryId", draft.categoryId === c.id ? null : c.id)} className="px-3 py-1 text-xs">
                {c.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Date</Label>
            <Input type="date" value={draft.date ?? ""} onChange={(e) => set("date", e.target.value || null)} />
          </div>
          <div>
            <Label>Time (optional)</Label>
            <Input
              type="time"
              value={draft.time ?? ""}
              onChange={(e) => {
                const t = e.target.value || null;
                setDraft((d) => ({ ...d, time: t, period: t ? periodFromTime(t) : d.period }));
              }}
            />
          </div>
        </div>

        {existing && (
          <div>
            <Label>Reschedule {existing.recurrence !== "none" && "this occurrence"}</Label>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="subtle" className="py-2 text-xs" onClick={() => move(todayISO())}>
                Today
              </Button>
              <Button type="button" variant="subtle" className="py-2 text-xs" onClick={() => move(toISO(addDays(fromISO(occ), 1)))}>
                <CalendarArrowUp size={14} /> +1 day
              </Button>
              <Button type="button" variant="subtle" className="py-2 text-xs" onClick={() => move(toISO(nextMonday(fromISO(occ))))}>
                Next week
              </Button>
            </div>
          </div>
        )}

        <div>
          <Label>Part of day</Label>
          <Segmented<Period>
            value={draft.period}
            onChange={(v) => set("period", v)}
            options={[
              { value: "morning", label: "🌅 Morning" },
              { value: "afternoon", label: "☀️ Afternoon" },
              { value: "evening", label: "🌙 Evening" },
            ]}
          />
        </div>

        <div>
          <Label>Priority</Label>
          <Segmented<Priority>
            value={draft.priority}
            onChange={(v) => set("priority", v)}
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Repeat</Label>
            <select
              value={draft.recurrence}
              onChange={(e) => set("recurrence", e.target.value as Recurrence)}
              className="w-full rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-sm text-ink-100 outline-none focus:border-accent/50"
            >
              <option value="none">Doesn&apos;t repeat</option>
              <option value="daily">Every day</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <Label>Linked goal</Label>
            <select
              value={draft.goalId ?? ""}
              onChange={(e) => set("goalId", e.target.value || null)}
              className="w-full rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-sm text-ink-100 outline-none focus:border-accent/50"
            >
              <option value="">None</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.icon} {g.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <Label>Tags</Label>
          <Input placeholder="focus, deep-work" value={tagText} onChange={(e) => setTagText(e.target.value)} />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-ink-900 px-4 py-3">
          <span className="text-sm text-ink-200">Show as calendar event</span>
          <input type="checkbox" className="h-5 w-5 accent-[#c9a86a]" checked={draft.isEvent} onChange={(e) => set("isEvent", e.target.checked)} />
        </label>

        <div>
          <Label>Notes</Label>
          <textarea
            value={draft.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={3}
            placeholder="Details, links, thoughts…"
            className="w-full resize-none rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-sm text-ink-100 outline-none placeholder:text-ink-400 focus:border-accent/50"
          />
        </div>
        <button type="submit" className="hidden" />
      </form>
    </Sheet>
  );
}
