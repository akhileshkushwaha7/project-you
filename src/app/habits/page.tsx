"use client";

import { useState } from "react";
import { addDays, format, subDays } from "date-fns";
import { ChevronLeft, ChevronRight, Flame, Plus, Trophy, Pencil } from "lucide-react";
import { useStore } from "@/lib/store";
import { useHabits } from "@/lib/hooks";
import { fromISO, habitScheduledOn, toISO, todayISO } from "@/lib/dates";
import { habitBestStreak, habitRate, habitStreak, habitsForDay, isHabitDone, weekDates } from "@/lib/selectors";
import { Button, Card, IconButton, PageHeader, Ring, cx } from "@/components/ui";
import { HabitEditor } from "@/components/habits/HabitEditor";

export default function HabitsPage() {
  const today = todayISO();
  const [anchor, setAnchor] = useState(today);
  const [editor, setEditor] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [showArchived, setShowArchived] = useState(false);
  const all = useHabits();
  const logs = useStore((s) => s.habitLogs);
  const toggle = useStore((s) => s.toggleHabit);

  const active = all.filter((h) => !h.archived);
  const archived = all.filter((h) => h.archived);
  const week = weekDates(anchor);

  const todayList = habitsForDay(active, today);
  const todayDone = todayList.filter((h) => isHabitDone(logs, h.id, today)).length;
  const todayPct = todayList.length ? Math.round((todayDone / todayList.length) * 100) : 0;
  const avg30 = active.length ? Math.round(active.reduce((a, h) => a + habitRate(h, logs, today, 30), 0) / active.length) : 0;
  const bestCurrent = active.reduce((best, h) => Math.max(best, habitStreak(h, logs, today)), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Daily rituals"
        title="Habits"
        action={
          <Button onClick={() => setEditor({ open: true, id: null })}>
            <Plus size={16} /> <span className="hidden sm:inline">New habit</span>
          </Button>
        }
      />

      <div className="stagger mb-6 grid grid-cols-3 gap-3">
        <Card className="flex flex-col items-center gap-2 p-4 sm:flex-row">
          <Ring pct={todayPct} size={52} stroke={5} color="#6fcf97">
            <span className="text-xs font-semibold">{todayPct}%</span>
          </Ring>
          <div className="text-center sm:text-left">
            <div className="text-[10px] uppercase tracking-[0.14em] text-ink-400">Today</div>
            <div className="text-lg font-semibold tabular-nums">
              {todayDone}/{todayList.length}
            </div>
          </div>
        </Card>
        <Card className="flex flex-col items-center justify-center p-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.14em] text-ink-400">30-day avg</div>
          <div className="font-display text-3xl text-ink-100">{avg30}%</div>
        </Card>
        <Card className="flex flex-col items-center justify-center p-4 text-center">
          <div className="text-[10px] uppercase tracking-[0.14em] text-ink-400">Top streak</div>
          <div className="flex items-center gap-1 font-display text-3xl text-orange-300">
            <Flame size={22} /> {bestCurrent}
          </div>
        </Card>
      </div>

      <Card className="p-3 sm:p-5">
        <div className="mb-3 flex items-center justify-between px-1">
          <div className="text-sm text-ink-200">
            {format(fromISO(week[0]), "d MMM")} – {format(fromISO(week[6]), "d MMM")}
          </div>
          <div className="flex items-center gap-1">
            {anchor !== today && (
              <Button variant="ghost" className="px-3 py-1 text-xs" onClick={() => setAnchor(today)}>
                This week
              </Button>
            )}
            <IconButton aria-label="Previous week" onClick={() => setAnchor(toISO(subDays(fromISO(anchor), 7)))}>
              <ChevronLeft size={18} />
            </IconButton>
            <IconButton aria-label="Next week" onClick={() => setAnchor(toISO(addDays(fromISO(anchor), 7)))}>
              <ChevronRight size={18} />
            </IconButton>
          </div>
        </div>

        {/* header row */}
        <div className="grid grid-cols-7 items-center gap-1 px-1 pb-2 sm:grid-cols-[minmax(0,1fr)_repeat(7,2.6rem)_6rem]">
          <span className="hidden sm:block" />
          {week.map((d) => (
            <div key={d} className={cx("text-center text-[10px] font-medium uppercase", d === today ? "text-accent" : "text-ink-400")}>
              {format(fromISO(d), "EEEEE")}
              <div className="text-[11px] tabular-nums normal-case">{format(fromISO(d), "d")}</div>
            </div>
          ))}
          <span className="hidden text-right text-[10px] uppercase tracking-wider text-ink-400 sm:block">30d</span>
        </div>

        <div className="space-y-1">
          {active.map((h) => {
            const streak = habitStreak(h, logs, today);
            const best = habitBestStreak(h, logs, today);
            const rate = habitRate(h, logs, today, 30);
            return (
              <div key={h.id} className="group grid grid-cols-7 items-center gap-1 rounded-2xl px-1 py-2 hover:bg-white/[0.02] sm:grid-cols-[minmax(0,1fr)_repeat(7,2.6rem)_6rem]">
                <button onClick={() => setEditor({ open: true, id: h.id })} className="col-span-7 mb-1.5 flex min-w-0 items-center gap-2.5 text-left sm:col-span-1 sm:mb-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-lg" style={{ background: `${h.color}1a` }}>
                    {h.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 truncate text-sm text-ink-100">
                      {h.name}
                      <Pencil size={11} className="shrink-0 text-ink-500 opacity-0 transition group-hover:opacity-100" />
                    </span>
                    <span className="flex items-center gap-2 text-[11px] text-ink-400">
                      <span className="flex items-center gap-0.5 text-orange-300/90">
                        <Flame size={11} /> {streak}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <Trophy size={10} /> {best}
                      </span>
                      <span className="sm:hidden">{rate}%</span>
                    </span>
                  </span>
                </button>
                {week.map((d) => {
                  const scheduled = habitScheduledOn(h, d);
                  const done = isHabitDone(logs, h.id, d);
                  const future = d > today;
                  return (
                    <button
                      key={d}
                      disabled={future}
                      onClick={() => toggle(h.id, d)}
                      aria-label={`${h.name} ${d}`}
                      className={cx(
                        "mx-auto grid h-9 w-full max-w-[2.75rem] place-items-center rounded-xl transition active:scale-90 sm:w-9",
                        done ? "animate-pop" : scheduled ? "bg-white/[0.05] hover:bg-white/[0.09]" : "bg-transparent",
                        future && "opacity-30",
                        d === today && !done && "ring-1 ring-accent/40"
                      )}
                      style={done ? { background: h.color } : undefined}
                    >
                      {done ? <span className="text-xs font-bold text-ink-950">✓</span> : !scheduled ? <span className="text-ink-600">·</span> : null}
                    </button>
                  );
                })}
                <div className="hidden items-center justify-end gap-2 sm:flex">
                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full" style={{ width: `${rate}%`, background: h.color }} />
                  </div>
                  <span className="w-8 text-right text-xs tabular-nums text-ink-300">{rate}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 12-week heatmap */}
      <Card className="mt-6 hidden md:block">
        <div className="mb-3 text-sm font-semibold text-ink-100">Last 12 weeks</div>
        <Heatmap />
      </Card>

      {archived.length > 0 && (
        <div className="mt-6">
          <button onClick={() => setShowArchived(!showArchived)} className="text-xs text-ink-400 hover:text-ink-100">
            {showArchived ? "Hide" : "Show"} archived ({archived.length})
          </button>
          {showArchived && (
            <div className="mt-3 flex flex-wrap gap-2">
              {archived.map((h) => (
                <button key={h.id} onClick={() => setEditor({ open: true, id: h.id })} className="rounded-full bg-white/[0.04] px-3 py-1.5 text-sm text-ink-300 hover:bg-white/[0.08]">
                  {h.icon} {h.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <HabitEditor open={editor.open} habitId={editor.id} onClose={() => setEditor((e) => ({ ...e, open: false }))} />
    </div>
  );
}

function Heatmap() {
  const habits = useHabits().filter((h) => !h.archived);
  const logs = useStore((s) => s.habitLogs);
  const today = todayISO();
  const start = weekDates(toISO(subDays(fromISO(today), 7 * 11)))[0];
  const days = Array.from({ length: 84 }, (_, i) => toISO(addDays(fromISO(start), i)));
  return (
    <div className="grid auto-cols-[1.15rem] grid-flow-col grid-rows-7 gap-1.5">
      {days.map((d) => {
        const list = habitsForDay(habits, d);
        const pct = d > today || !list.length ? 0 : list.filter((h) => isHabitDone(logs, h.id, d)).length / list.length;
        return (
          <div
            key={d}
            title={`${d}: ${Math.round(pct * 100)}%`}
            className={cx("h-[1.15rem] rounded-[5px]", d === today && "ring-1 ring-accent")}
            style={{ background: d > today ? "transparent" : pct === 0 ? "rgba(255,255,255,0.04)" : `rgba(111,207,151,${0.15 + pct * 0.85})` }}
          />
        );
      })}
    </div>
  );
}
