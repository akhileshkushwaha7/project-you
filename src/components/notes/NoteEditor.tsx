"use client";

import { useEffect, useState } from "react";
import { Pin, Trash2 } from "lucide-react";
import type { Note } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { useGoals, useTasks } from "@/lib/hooks";
import { Button, Input, Label, Sheet, cx } from "../ui";

type Draft = Pick<Note, "title" | "body" | "date" | "goalId" | "taskId" | "pinned">;

export function NoteEditor() {
  const { open, id, defaults } = useUI((s) => s.noteEditor);
  const close = useUI((s) => s.closeNote);
  const existing = useStore((s) => (id ? s.notes[id] : null));
  const { addNote, patch, remove } = useStore.getState();
  const goals = useGoals();
  const tasks = useTasks();
  const [d, setD] = useState<Draft>({ title: "", body: "", date: null, goalId: null, taskId: null, pinned: false });

  useEffect(() => {
    if (!open) return;
    setD(
      existing
        ? { title: existing.title, body: existing.body, date: existing.date, goalId: existing.goalId, taskId: existing.taskId, pinned: existing.pinned }
        : { title: "", body: "", date: null, goalId: null, taskId: null, pinned: false, ...(defaults as Partial<Draft>) }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id]);

  const save = () => {
    if (!d.title.trim() && !d.body.trim()) return close();
    if (existing) patch("notes", existing.id, d);
    else addNote(d);
    close();
  };

  const selectCls = "w-full rounded-2xl border border-white/[0.07] bg-ink-900 px-3 py-3 text-sm text-ink-100 outline-none focus:border-accent/50";

  return (
    <Sheet
      open={open}
      onClose={save}
      title={existing ? "Note" : "New note"}
      footer={
        <>
          {existing && (
            <Button
              variant="danger"
              aria-label="Delete note"
              onClick={() => {
                remove("notes", existing.id);
                close();
              }}
            >
              <Trash2 size={16} />
            </Button>
          )}
          <Button variant="subtle" aria-label="Pin note" onClick={() => setD({ ...d, pinned: !d.pinned })} className={cx(d.pinned && "text-accent")}>
            <Pin size={16} fill={d.pinned ? "currentColor" : "none"} />
          </Button>
          <Button className="flex-1" onClick={save}>
            Done
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input placeholder="Title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} className="font-display text-lg" />
        <textarea
          value={d.body}
          onChange={(e) => setD({ ...d, body: e.target.value })}
          rows={9}
          placeholder="Write freely…"
          className="w-full resize-none rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-[15px] leading-relaxed text-ink-100 outline-none placeholder:text-ink-400 focus:border-accent/50"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Label>Date</Label>
            <Input type="date" value={d.date ?? ""} onChange={(e) => setD({ ...d, date: e.target.value || null })} className="px-3 text-sm" />
          </div>
          <div>
            <Label>Goal</Label>
            <select value={d.goalId ?? ""} onChange={(e) => setD({ ...d, goalId: e.target.value || null })} className={selectCls}>
              <option value="">—</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.icon} {g.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Task</Label>
            <select value={d.taskId ?? ""} onChange={(e) => setD({ ...d, taskId: e.target.value || null })} className={selectCls}>
              <option value="">—</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
