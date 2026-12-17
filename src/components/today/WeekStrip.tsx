"use client";

import Link from "next/link";
import { format } from "date-fns";
import type { ISODate } from "@/lib/types";
import { fromISO, todayISO } from "@/lib/dates";
import { useTasks } from "@/lib/hooks";
import { dayStats, weekDates } from "@/lib/selectors";
import { Card, CardTitle, cx } from "../ui";

export function WeekStrip({ date }: { date: ISODate }) {
  const tasks = useTasks();
  const days = weekDates(date);
  const today = todayISO();
  return (
    <Card>
      <CardTitle action={<Link href="/calendar" className="text-xs text-ink-400 hover:text-accent">Calendar →</Link>}>This week</CardTitle>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const s = dayStats(tasks, d);
          const pct = s.total ? s.done / s.total : 0;
          return (
            <Link
              key={d}
              href={`/calendar?d=${d}`}
              className={cx(
                "flex flex-col items-center gap-1 rounded-2xl py-2.5 transition hover:bg-white/[0.05]",
                d === today && "bg-accent/10 ring-1 ring-accent/30"
              )}
            >
              <span className="text-[10px] uppercase text-ink-400">{format(fromISO(d), "EEE")}</span>
              <span className={cx("text-base font-semibold tabular-nums", d === today ? "text-accent" : "text-ink-100")}>{format(fromISO(d), "d")}</span>
              <div className="h-1 w-6 overflow-hidden rounded-full bg-white/[0.08]">
                <div className="h-full bg-accent/80" style={{ width: `${pct * 100}%` }} />
              </div>
              <span className="text-[10px] tabular-nums text-ink-400">{s.total || "·"}</span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
