"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, CheckSquare, Pin, Plus, Search, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { useNotes } from "@/lib/hooks";
import { fromISO } from "@/lib/dates";
import { useUI } from "@/lib/ui";
import { Button, Card, Empty, PageHeader, cx } from "@/components/ui";

type Filter = "all" | "pinned" | "dated" | "goals" | "tasks";

export default function NotesPage() {
  const notes = useNotes();
  const goals = useStore((s) => s.goals);
  const tasks = useStore((s) => s.tasks);
  const openNote = useUI((s) => s.openNote);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return notes.filter((n) => {
      if (filter === "pinned" && !n.pinned) return false;
      if (filter === "dated" && !n.date) return false;
      if (filter === "goals" && !n.goalId) return false;
      if (filter === "tasks" && !n.taskId) return false;
      if (!needle) return true;
      const goal = n.goalId ? goals[n.goalId]?.title ?? "" : "";
      const task = n.taskId ? tasks[n.taskId]?.title ?? "" : "";
      return `${n.title} ${n.body} ${goal} ${task} ${n.date ?? ""}`.toLowerCase().includes(needle);
    });
  }, [notes, q, filter, goals, tasks]);

  const FILTERS: { v: Filter; label: string }[] = [
    { v: "all", label: "All" },
    { v: "pinned", label: "Pinned" },
    { v: "dated", label: "Daily" },
    { v: "goals", label: "Goals" },
    { v: "tasks", label: "Tasks" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Thoughts & reflections"
        title="Notes"
        action={
          <Button onClick={() => openNote(null)}>
            <Plus size={16} /> <span className="hidden sm:inline">New note</span>
          </Button>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search notes, goals, tasks…"
            className="w-full rounded-2xl border border-white/[0.07] bg-ink-850 py-3 pl-11 pr-4 text-[15px] text-ink-100 outline-none placeholder:text-ink-400 focus:border-accent/50"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.v}
              onClick={() => setFilter(f.v)}
              className={cx("rounded-full px-3.5 py-1.5 text-xs font-medium transition", filter === f.v ? "bg-accent text-ink-950" : "bg-white/[0.04] text-ink-300 hover:bg-white/[0.08]")}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <Empty icon="📝" title={q ? "No matching notes" : "No notes yet"} sub="Capture ideas, reflections and plans — link them to a day, goal or task." action={<Button onClick={() => openNote(null)}>Write a note</Button>} />
      ) : (
        <div className="stagger columns-1 gap-4 sm:columns-2 xl:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid">
          {results.map((n) => {
            const goal = n.goalId ? goals[n.goalId] : null;
            const task = n.taskId ? tasks[n.taskId] : null;
            return (
              <button key={n.id} onClick={() => openNote(n.id)} className="block w-full text-left">
                <Card className="transition hover:border-white/[0.12] hover:bg-ink-800/80" as="div">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg leading-snug text-ink-100">{highlight(n.title || "Untitled", q)}</h3>
                    {n.pinned && <Pin size={14} className="mt-1 shrink-0 text-accent" fill="currentColor" />}
                  </div>
                  <p className="mt-2 line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-ink-300">{highlight(n.body, q)}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-ink-400">
                    {n.date && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5">
                        <CalendarDays size={11} /> {format(fromISO(n.date), "d MMM")}
                      </span>
                    )}
                    {goal && !goal.deleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5">
                        <Target size={11} /> {goal.title}
                      </span>
                    )}
                    {task && !task.deleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5">
                        <CheckSquare size={11} /> {task.title}
                      </span>
                    )}
                    <span className="ml-auto">{format(new Date(n.updatedAt), "d MMM")}</span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function highlight(text: string, q: string) {
  const needle = q.trim();
  if (!needle) return text;
  const i = text.toLowerCase().indexOf(needle.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-accent/30 px-0.5 text-ink-100">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  );
}
