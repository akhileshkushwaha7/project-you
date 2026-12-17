"use client";

import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import type { Goal, GoalCategory, GoalMode, SubTask } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useHabits } from "@/lib/hooks";
import { uid } from "@/lib/dates";
import { Button, Input, Label, Segmented, Sheet } from "../ui";
import { GOAL_CATEGORIES, GOAL_ORDER } from "./goalMeta";

type Draft = Omit<Goal, "id" | "updatedAt" | "deleted">;

export function GoalEditor({ open, goalId, defaultCategory, onClose }: { open: boolean; goalId: string | null; defaultCategory?: GoalCategory; onClose: () => void }) {
  const existing = useStore((s) => (goalId ? s.goals[goalId] : null));
  const habits = useHabits().filter((h) => !h.archived);
  const { addGoal, patch, remove } = useStore.getState();
  const blank = (): Draft => ({
    title: "",
    category: defaultCategory ?? "health",
    year: new Date().getFullYear(),
    mode: "manual",
    current: 0,
    target: 10,
    unit: "",
    deadline: `${new Date().getFullYear()}-12-31`,
    habitId: null,
    subtasks: [],
    icon: "🎯",
  });
  const [d, setD] = useState<Draft>(blank());
  const [newSub, setNewSub] = useState("");

  useEffect(() => {
    if (open) setD(existing ? { ...existing } : blank());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, goalId]);

  const save = () => {
    if (!d.title.trim()) return;
    if (existing) patch("goals", existing.id, d);
    else addGoal(d);
    onClose();
  };

  const addSub = () => {
    if (!newSub.trim()) return;
    setD({ ...d, subtasks: [...d.subtasks, { id: uid(), title: newSub.trim(), done: false } as SubTask] });
    setNewSub("");
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={existing ? "Edit goal" : "New goal"}
      footer={
        <>
          {existing && (
            <Button
              variant="danger"
              aria-label="Delete goal"
              onClick={() => {
                remove("goals", existing.id);
                onClose();
              }}
            >
              <Trash2 size={16} />
            </Button>
          )}
          <Button variant="subtle" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={save} disabled={!d.title.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex gap-2">
          <Input value={d.icon} onChange={(e) => setD({ ...d, icon: e.target.value })} className="w-16 text-center text-xl" aria-label="Emoji" maxLength={4} />
          <Input autoFocus={!existing} placeholder="e.g. Run a 10K" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        </div>

        <div>
          <Label>Category</Label>
          <div className="flex flex-wrap gap-2">
            {GOAL_ORDER.map((c) => {
              const m = GOAL_CATEGORIES[c];
              const active = d.category === c;
              return (
                <button
                  key={c}
                  onClick={() => setD({ ...d, category: c })}
                  className="rounded-full px-3 py-1.5 text-xs font-medium transition"
                  style={{ color: m.color, background: active ? `${m.color}26` : "transparent", boxShadow: `inset 0 0 0 1px ${m.color}${active ? "66" : "22"}` }}
                >
                  {m.icon} {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <Label>Track progress by</Label>
          <Segmented<GoalMode>
            value={d.mode}
            onChange={(mode) => setD({ ...d, mode })}
            options={[
              { value: "manual", label: "Number" },
              { value: "habit", label: "Habit check-ins" },
              { value: "subtasks", label: "Sub-tasks" },
            ]}
          />
          <p className="mt-2 text-xs text-ink-400">
            {d.mode === "manual" && "Update the current value yourself (or complete linked tasks to add +1)."}
            {d.mode === "habit" && "Every check-in of the linked habit this year counts automatically."}
            {d.mode === "subtasks" && "Progress = completed sub-tasks / total."}
          </p>
        </div>

        {d.mode === "habit" && (
          <div>
            <Label>Linked habit</Label>
            <select
              value={d.habitId ?? ""}
              onChange={(e) => setD({ ...d, habitId: e.target.value || null })}
              className="w-full rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-sm text-ink-100 outline-none"
            >
              <option value="">Choose a habit…</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.icon} {h.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {d.mode !== "subtasks" && (
          <div className="grid grid-cols-3 gap-3">
            {d.mode === "manual" && (
              <div>
                <Label>Current</Label>
                <Input type="number" inputMode="decimal" value={d.current} onChange={(e) => setD({ ...d, current: Number(e.target.value) })} />
              </div>
            )}
            <div>
              <Label>Target</Label>
              <Input type="number" inputMode="decimal" value={d.target} onChange={(e) => setD({ ...d, target: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Unit</Label>
              <Input placeholder="times" value={d.unit} onChange={(e) => setD({ ...d, unit: e.target.value })} />
            </div>
          </div>
        )}

        <div>
          <Label>Deadline</Label>
          <Input type="date" value={d.deadline ?? ""} onChange={(e) => setD({ ...d, deadline: e.target.value || null })} />
        </div>

        <div>
          <Label>Sub-tasks</Label>
          <div className="space-y-1.5">
            {d.subtasks.map((s) => (
              <div key={s.id} className="flex items-center gap-2 rounded-xl bg-ink-900 px-3 py-2 text-sm">
                <input type="checkbox" className="accent-[#c9a86a]" checked={s.done} onChange={() => setD({ ...d, subtasks: d.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
                <input
                  className="flex-1 bg-transparent text-ink-100 outline-none"
                  value={s.title}
                  onChange={(e) => setD({ ...d, subtasks: d.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x)) })}
                />
                <button onClick={() => setD({ ...d, subtasks: d.subtasks.filter((x) => x.id !== s.id) })} className="text-ink-400 hover:text-red-300" aria-label="Remove sub-task">
                  <X size={14} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input placeholder="Add a step…" value={newSub} onChange={(e) => setNewSub(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSub())} className="py-2 text-sm" />
              <Button variant="subtle" onClick={addSub}>
                Add
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
