"use client";

import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import type { Habit } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useCategories } from "@/lib/hooks";
import { WEEKDAY_SHORT } from "@/lib/dates";
import { Button, Chip, Input, Label, Sheet, cx } from "../ui";

const COLORS = ["#6fcf97", "#56ccf2", "#7aa2f7", "#bb9af7", "#eb6f92", "#f2994a", "#f2c94c", "#c9a86a"];
const ICONS = ["🏋️", "🧘", "🌙", "🛠️", "⏰", "💰", "🚫", "💊", "🥗", "📚", "💧", "🚶", "✍️", "🎸", "🧠", "🙏"];

type Draft = Pick<Habit, "name" | "icon" | "color" | "days" | "categoryId" | "archived">;

export function HabitEditor({ open, habitId, onClose }: { open: boolean; habitId: string | null; onClose: () => void }) {
  const existing = useStore((s) => (habitId ? s.habits[habitId] : null));
  const { addHabit, patch, remove } = useStore.getState();
  const { list: cats } = useCategories();
  const [d, setD] = useState<Draft>({ name: "", icon: "✨", color: COLORS[0], days: [], categoryId: null, archived: false });

  useEffect(() => {
    if (!open) return;
    setD(existing ? { name: existing.name, icon: existing.icon, color: existing.color, days: existing.days, categoryId: existing.categoryId, archived: existing.archived } : { name: "", icon: "✨", color: COLORS[0], days: [], categoryId: null, archived: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, habitId]);

  const save = () => {
    if (!d.name.trim()) return;
    if (existing) patch("habits", existing.id, d);
    else addHabit(d);
    onClose();
  };
  const toggleDay = (i: number) => setD({ ...d, days: d.days.includes(i) ? d.days.filter((x) => x !== i) : [...d.days, i].sort() });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={existing ? "Edit habit" : "New habit"}
      footer={
        <>
          {existing && (
            <>
              <Button
                variant="danger"
                aria-label="Delete habit"
                onClick={() => {
                  if (confirm("Delete this habit and hide its history?")) {
                    remove("habits", existing.id);
                    onClose();
                  }
                }}
              >
                <Trash2 size={16} />
              </Button>
              <Button
                variant="subtle"
                onClick={() => {
                  patch("habits", existing.id, { archived: !existing.archived });
                  onClose();
                }}
              >
                {existing.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                {existing.archived ? "Restore" : "Archive"}
              </Button>
            </>
          )}
          <Button className="flex-1" onClick={save} disabled={!d.name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <Input autoFocus={!existing} placeholder="e.g. Drink 2L water" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
        <div>
          <Label>Icon</Label>
          <div className="flex flex-wrap gap-1.5">
            {ICONS.map((i) => (
              <button key={i} onClick={() => setD({ ...d, icon: i })} className={cx("grid h-10 w-10 place-items-center rounded-xl text-lg transition", d.icon === i ? "bg-white/[0.12] ring-1 ring-accent/50" : "bg-white/[0.03] hover:bg-white/[0.07]")}>
                {i}
              </button>
            ))}
            <Input value={d.icon} onChange={(e) => setD({ ...d, icon: e.target.value })} className="h-10 w-14 px-2 py-0 text-center" maxLength={4} aria-label="Custom emoji" />
          </div>
        </div>
        <div>
          <Label>Color</Label>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button key={c} onClick={() => setD({ ...d, color: c })} aria-label={c} className={cx("h-8 w-8 rounded-full transition", d.color === c && "ring-2 ring-white/70 ring-offset-2 ring-offset-ink-850")} style={{ background: c }} />
            ))}
          </div>
        </div>
        <div>
          <Label>Repeat on {d.days.length === 0 && "· every day"}</Label>
          <div className="flex gap-1.5">
            {WEEKDAY_SHORT.map((w, i) => (
              <button
                key={i}
                onClick={() => toggleDay(i)}
                className={cx("h-10 flex-1 rounded-xl text-sm font-medium transition", d.days.length === 0 || d.days.includes(i) ? "text-ink-950" : "bg-white/[0.04] text-ink-400")}
                style={d.days.length === 0 || d.days.includes(i) ? { background: d.color } : undefined}
              >
                {w}
              </button>
            ))}
          </div>
          {d.days.length > 0 && (
            <button onClick={() => setD({ ...d, days: [] })} className="mt-2 text-xs text-ink-400 hover:text-accent">
              Reset to every day
            </button>
          )}
        </div>
        <div>
          <Label>Category (optional)</Label>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <Chip key={c.id} color={c.color} active={d.categoryId === c.id} onClick={() => setD({ ...d, categoryId: d.categoryId === c.id ? null : c.id })} className="px-3 py-1 text-xs">
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
