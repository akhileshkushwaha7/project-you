"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { addMonths, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek, eachDayOfInterval } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, NotebookPen } from "lucide-react";
import { useStore } from "@/lib/store";
import { useHabits, useNotes, useTasks } from "@/lib/hooks";
import { fromISO, toISO, todayISO, bigDate } from "@/lib/dates";
import { dayStats, habitsForDay, isHabitDone, tasksOn } from "@/lib/selectors";
import { useUI } from "@/lib/ui";
import { Button, Card, IconButton, PageHeader, ProgressBar, cx } from "@/components/ui";
import { TaskGroups } from "@/components/tasks/TaskGroups";

export default function CalendarPage() {
  return (
    <Suspense>
      <CalendarInner />
    </Suspense>
  );
}

function CalendarInner() {
  const params = useSearchParams();
  const initial = params.get("d") ?? todayISO();
  const [selected, setSelected] = useState(initial);
  const [month, setMonth] = useState(startOfMonth(fromISO(initial)));

  const tasks = useTasks();
  const habits = useHabits();
  const notes = useNotes();
  const logs = useStore((s) => s.habitLogs);
  const { openTask, openNote } = useUI();
  const today = todayISO();

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }).map(toISO),
    [month]
  );

  const cellData = useMemo(() => {
    const map: Record<string, { total: number; done: number; events: number; habitPct: number; hasNote: boolean }> = {};
    for (const d of days) {
      const s = dayStats(tasks, d);
      const hl = habitsForDay(habits, d);
      const hd = d <= today ? hl.filter((h) => isHabitDone(logs, h.id, d)).length : 0;
      map[d] = { ...s, habitPct: hl.length ? hd / hl.length : 0, hasNote: notes.some((n) => n.date === d) };
    }
    return map;
  }, [days, tasks, habits, logs, notes, today]);

  const dayTasks = tasksOn(tasks, selected);
  const dayNotes = notes.filter((n) => n.date === selected);
  const hl = habitsForDay(habits, selected);
  const hd = hl.filter((h) => isHabitDone(logs, h.id, selected));

  const go = (n: number) => setMonth((m) => addMonths(m, n));

  return (
    <div>
      <PageHeader
        eyebrow="Calendar"
        title={format(month, "MMMM yyyy")}
        action={
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              className="px-3 py-1.5 text-xs"
              onClick={() => {
                setMonth(startOfMonth(new Date()));
                setSelected(today);
              }}
            >
              Today
            </Button>
            <IconButton onClick={() => go(-1)} aria-label="Previous month">
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton onClick={() => go(1)} aria-label="Next month">
              <ChevronRight size={18} />
            </IconButton>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-3 sm:p-5 lg:col-span-7 xl:col-span-8">
          <div className="mb-2 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-400">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {days.map((d) => {
              const c = cellData[d];
              const inMonth = isSameMonth(fromISO(d), month);
              const isSel = d === selected;
              const isToday = d === today;
              return (
                <button
                  key={d}
                  onClick={() => {
                    setSelected(d);
                    if (!inMonth) setMonth(startOfMonth(fromISO(d)));
                  }}
                  className={cx(
                    "relative flex aspect-square flex-col items-center rounded-2xl p-1 transition sm:aspect-[1/0.9] sm:items-start sm:p-2",
                    isSel ? "bg-accent/15 ring-1 ring-accent/50" : "hover:bg-white/[0.04]",
                    !inMonth && "opacity-35"
                  )}
                >
                  <span
                    className={cx(
                      "grid h-7 w-7 place-items-center rounded-full text-sm tabular-nums",
                      isToday ? "bg-accent font-semibold text-ink-950" : isSel ? "text-accent" : "text-ink-100"
                    )}
                  >
                    {format(fromISO(d), "d")}
                  </span>
                  {/* desktop: counts */}
                  <div className="mt-auto hidden w-full space-y-1 sm:block">
                    {c.total > 0 && (
                      <div className="text-left text-[10px] tabular-nums text-ink-300">
                        {c.done}/{c.total} tasks
                      </div>
                    )}
                    {c.habitPct > 0 && <ProgressBar pct={c.habitPct * 100} color="#6fcf97" height={3} />}
                  </div>
                  {/* dots */}
                  <div className="mt-auto flex items-center gap-[3px] sm:absolute sm:right-2 sm:top-2.5 sm:mt-0">
                    {c.total - c.events > 0 && <Dot color={c.done === c.total ? "#5d6577" : "#c9a86a"} />}
                    {c.events > 0 && <Dot color="#7aa2f7" />}
                    {c.habitPct >= 0.6 && <Dot color="#6fcf97" className="sm:hidden" />}
                    {c.hasNote && <Dot color="#bb9af7" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 px-1 text-[11px] text-ink-400">
            <Legend color="#c9a86a" label="Tasks" />
            <Legend color="#7aa2f7" label="Events" />
            <Legend color="#6fcf97" label="Habits done" />
            <Legend color="#bb9af7" label="Notes" />
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-5 xl:col-span-4">
          <Card className="animate-fade-up" key={selected}>
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">{selected === today ? "Today" : format(fromISO(selected), "yyyy")}</div>
                <h2 className="font-display text-2xl text-ink-100">{bigDate(selected)}</h2>
              </div>
              <Button className="px-3 py-2 text-xs" onClick={() => openTask(null, { date: selected })}>
                <Plus size={14} /> Task
              </Button>
            </div>

            {dayTasks.length === 0 ? (
              <button
                onClick={() => openTask(null, { date: selected })}
                className="w-full rounded-2xl border border-dashed border-white/[0.08] py-8 text-sm text-ink-400 hover:border-accent/30 hover:text-ink-200"
              >
                Nothing planned. Tap to add a task or event.
              </button>
            ) : (
              <TaskGroups tasks={dayTasks} date={selected} compact />
            )}

            {hl.length > 0 && selected <= today && (
              <div className="mt-5 border-t border-white/[0.05] pt-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-[0.12em] text-ink-400">Habits</span>
                  <span className="tabular-nums text-ink-300">
                    {hd.length}/{hl.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {hl.map((h) => {
                    const done = isHabitDone(logs, h.id, selected);
                    return (
                      <button
                        key={h.id}
                        onClick={() => useStore.getState().toggleHabit(h.id, selected)}
                        title={h.name}
                        className={cx("rounded-full px-2.5 py-1 text-xs transition", done ? "bg-emerald-400/15 text-emerald-200" : "bg-white/[0.04] text-ink-400")}
                      >
                        {h.icon} {h.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 border-t border-white/[0.05] pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-400">Notes</span>
                <button onClick={() => openNote(null, { date: selected })} className="flex items-center gap-1 text-xs text-ink-400 hover:text-accent">
                  <NotebookPen size={13} /> Add
                </button>
              </div>
              {dayNotes.map((n) => (
                <button key={n.id} onClick={() => openNote(n.id)} className="mb-1.5 block w-full rounded-2xl bg-white/[0.03] px-3 py-2 text-left hover:bg-white/[0.05]">
                  <div className="text-sm text-ink-100">{n.title || "Untitled"}</div>
                  <div className="line-clamp-2 text-xs text-ink-400">{n.body}</div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Dot({ color, className }: { color: string; className?: string }) {
  return <span className={cx("h-1.5 w-1.5 rounded-full", className)} style={{ background: color }} />;
}
function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <Dot color={color} />
      {label}
    </span>
  );
}
