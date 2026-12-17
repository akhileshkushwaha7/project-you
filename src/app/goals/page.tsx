"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { GoalCategory } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useGoals } from "@/lib/hooks";
import { goalProgress, isGoalActive } from "@/lib/selectors";
import { todayISO } from "@/lib/dates";
import { Button, Card, PageHeader, ProgressBar, Ring } from "@/components/ui";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalEditor } from "@/components/goals/GoalEditor";
import { GOAL_CATEGORIES, GOAL_ORDER } from "@/components/goals/goalMeta";

export default function GoalsPage() {
  const today = todayISO();
  const goals = useGoals().filter((g) => isGoalActive(g, today));
  const logs = useStore((s) => s.habitLogs);
  const [editor, setEditor] = useState<{ open: boolean; id: string | null; cat?: GoalCategory }>({ open: false, id: null });

  const progress = goals.map((g) => goalProgress(g, logs).pct);
  const overall = progress.length ? Math.round(progress.reduce((a, b) => a + b, 0) / progress.length) : 0;
  const completed = progress.filter((p) => p >= 100).length;

  return (
    <div>
      <PageHeader
        eyebrow="Yearly goals"
        title="Goals"
        action={
          <Button onClick={() => setEditor({ open: true, id: null })}>
            <Plus size={16} /> <span className="hidden sm:inline">New goal</span>
          </Button>
        }
      />

      <Card className="mb-6 animate-fade-up">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Ring pct={overall} size={84} stroke={7}>
              <span className="font-display text-xl text-ink-100">{overall}%</span>
            </Ring>
            <div>
              <div className="text-sm text-ink-300">Overall progress</div>
              <div className="font-display text-2xl text-ink-100">
                {completed} of {goals.length} done
              </div>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
            {GOAL_ORDER.map((c) => {
              const gs = goals.filter((g) => g.category === c);
              const pct = gs.length ? Math.round(gs.reduce((a, g) => a + goalProgress(g, logs).pct, 0) / gs.length) : 0;
              const m = GOAL_CATEGORIES[c];
              return (
                <a key={c} href={`#cat-${c}`} className="block">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-300">
                      {m.icon} {m.label}
                    </span>
                    <span className="tabular-nums text-ink-400">{pct}%</span>
                  </div>
                  <ProgressBar pct={pct} color={m.color} height={4} />
                </a>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="space-y-10">
        {GOAL_ORDER.map((c) => {
          const m = GOAL_CATEGORIES[c];
          const gs = goals.filter((g) => g.category === c);
          return (
            <section key={c} id={`cat-${c}`} className="scroll-mt-24">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-xl text-ink-100">
                  <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
                  {m.label}
                  <span className="font-sans text-xs text-ink-400">{gs.length}</span>
                </h2>
                <button onClick={() => setEditor({ open: true, id: null, cat: c })} className="flex items-center gap-1 text-xs text-ink-400 hover:text-accent">
                  <Plus size={14} /> Add
                </button>
              </div>
              {gs.length === 0 ? (
                <button
                  onClick={() => setEditor({ open: true, id: null, cat: c })}
                  className="w-full rounded-3xl border border-dashed border-white/[0.07] py-6 text-sm text-ink-400 hover:border-accent/30"
                >
                  No {m.label.toLowerCase()} goals yet
                </button>
              ) : (
                <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {gs.map((g) => (
                    <GoalCard key={g.id} goal={g} onEdit={() => setEditor({ open: true, id: g.id })} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <GoalEditor open={editor.open} goalId={editor.id} defaultCategory={editor.cat} onClose={() => setEditor((e) => ({ ...e, open: false }))} />
    </div>
  );
}
