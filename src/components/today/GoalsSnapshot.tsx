"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { useGoals } from "@/lib/hooks";
import { goalProgress, isGoalActive } from "@/lib/selectors";
import { todayISO } from "@/lib/dates";
import { GOAL_CATEGORIES } from "../goals/goalMeta";
import { Card, CardTitle, ProgressBar } from "../ui";

export function GoalsSnapshot() {
  const goals = useGoals();
  const logs = useStore((s) => s.habitLogs);
  const today = todayISO();
  const list = goals
    .filter((g) => isGoalActive(g, today))
    .map((g) => ({ g, p: goalProgress(g, logs) }))
    .filter((x) => x.p.pct < 100)
    .sort((a, b) => b.p.pct - a.p.pct)
    .slice(0, 4);

  return (
    <Card>
      <CardTitle action={<Link href="/goals" className="text-xs text-ink-400 hover:text-accent">All goals →</Link>} sub="In progress">
        Goals
      </CardTitle>
      <div className="space-y-4">
        {list.map(({ g, p }) => {
          const meta = GOAL_CATEGORIES[g.category];
          return (
            <Link key={g.id} href={`/goals#${g.id}`} className="block">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                <span className="truncate text-ink-100">
                  <span className="mr-1.5">{g.icon}</span>
                  {g.title}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-ink-300">{p.pct}%</span>
              </div>
              <ProgressBar pct={p.pct} color={meta.color} />
            </Link>
          );
        })}
        {list.length === 0 && <p className="text-sm text-ink-400">No goals in progress yet.</p>}
      </div>
    </Card>
  );
}
