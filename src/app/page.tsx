"use client";

import { useEffect, useState } from "react";
import { todayISO, bigDate, greeting } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { useHabits, useTasks } from "@/lib/hooks";
import { tasksOn, habitsForDay, isHabitDone, energyColor } from "@/lib/selectors";
import { isTaskDoneOn } from "@/lib/dates";
import { Card, CardTitle, Ring } from "@/components/ui";
import { TaskGroups } from "@/components/tasks/TaskGroups";
import { EnergyCard } from "@/components/today/EnergyCard";
import { HabitChecklist } from "@/components/today/HabitChecklist";
import { GoalsSnapshot } from "@/components/today/GoalsSnapshot";
import { WeekStrip } from "@/components/today/WeekStrip";

export default function TodayPage() {
  // keep "today" fresh if the app stays open past midnight
  const [date, setDate] = useState(todayISO());
  useEffect(() => {
    const t = setInterval(() => setDate(todayISO()), 60_000);
    return () => clearInterval(t);
  }, []);

  const tasks = useTasks();
  const habits = useHabits();
  const logs = useStore((s) => s.habitLogs);
  const energy = useStore((s) => s.energy[date]);

  const todays = tasksOn(tasks, date);
  const tDone = todays.filter((t) => isTaskDoneOn(t, date)).length;
  const hList = habitsForDay(habits, date);
  const hDone = hList.filter((h) => isHabitDone(logs, h.id, date)).length;
  const taskPct = todays.length ? Math.round((tDone / todays.length) * 100) : 0;
  const habitPct = hList.length ? Math.round((hDone / hList.length) * 100) : 0;
  const energyLogged = !!energy && !energy.deleted;
  const energyVal = energyLogged ? energy.value : 0;

  return (
    <div className="space-y-6">
      {/* ── Header / command center hero ── */}
      <header className="animate-fade-up">
        <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent/80">{greeting()}</div>
        <h1 className="mt-2 font-display text-[2.4rem] leading-[1.05] text-ink-100 sm:text-5xl lg:text-6xl">{bigDate(date)}</h1>
        <p className="mt-3 max-w-xl text-[15px] italic leading-relaxed text-ink-300">
          <span className="not-italic text-accent">your greatest project</span> — I deserve to enjoy the life I am building
        </p>
      </header>

      {/* ── Today at a glance ── */}
      <div className="stagger grid grid-cols-3 gap-3">
        <Stat label="Tasks" value={`${tDone}/${todays.length}`} pct={taskPct} color="#c9a86a" />
        <Stat label="Habits" value={`${hDone}/${hList.length}`} pct={habitPct} color="#6fcf97" />
        <Stat label="Energy" value={energyLogged ? `${energyVal}%` : "–"} pct={energyVal} color={energyColor(energyVal)} />
      </div>

      {/* ── Dashboard grid ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="stagger space-y-6 lg:col-span-7">
          <Card>
            <CardTitle sub={todays.length ? `${todays.length - tDone} left · ${taskPct}% complete` : "A clear day — add what matters"}>Today&apos;s plan</CardTitle>
            <TaskGroups tasks={todays} date={date} />
          </Card>
          <div className="hidden lg:block">
            <WeekStrip date={date} />
          </div>
        </div>
        <div className="stagger space-y-6 lg:col-span-5">
          <EnergyCard date={date} />
          <HabitChecklist date={date} />
          <GoalsSnapshot />
          <div className="lg:hidden">
            <WeekStrip date={date} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <Card className="flex flex-col items-center gap-2 p-3 sm:flex-row sm:gap-4 sm:p-4">
      <Ring pct={pct} size={48} stroke={4.5} color={color}>
        <span className="text-[10px] font-semibold tabular-nums text-ink-200">{pct}%</span>
      </Ring>
      <div className="text-center sm:text-left">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">{label}</div>
        <div className="text-lg font-semibold tabular-nums text-ink-100">{value}</div>
      </div>
    </Card>
  );
}
