"use client";

import { subDays, format } from "date-fns";
import type { ISODate } from "@/lib/types";
import { useStore } from "@/lib/store";
import { fromISO, toISO } from "@/lib/dates";
import { energyColor, energyMessage } from "@/lib/selectors";
import { Card } from "../ui";

export function EnergyCard({ date }: { date: ISODate }) {
  const energy = useStore((s) => s.energy);
  const setEnergy = useStore((s) => s.setEnergy);
  const entry = energy[date];
  const logged = !!entry && !entry.deleted;
  const value = logged ? entry.value : 0;
  const color = logged ? energyColor(value) : "#5d6577";
  const msg = logged ? energyMessage(value) : { title: "Not logged yet", line: "Slide to check in with yourself — how much energy do you have today?" };

  const week = Array.from({ length: 7 }, (_, i) => {
    const iso = toISO(subDays(fromISO(date), 6 - i));
    const e = energy[iso];
    return { iso, v: e && !e.deleted ? e.value : null };
  });

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl transition-colors duration-700" style={{ background: color }} />
      <div className="relative">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">Energy</div>
        <h2 className="mt-1 font-display text-xl text-ink-100">How much is in you today?</h2>

        <div className="mt-4 flex items-end justify-between">
          <div className="font-display text-6xl tabular-nums leading-none transition-colors duration-500" style={{ color }}>
            {logged ? value : "–"}
            <span className="text-2xl text-ink-400">%</span>
          </div>
          <div className="flex h-12 items-end gap-1.5" aria-label="Last 7 days">
            {week.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1">
                <div className="flex w-2.5 flex-col justify-end overflow-hidden rounded-full bg-white/[0.06]" style={{ height: 36 }}>
                  <div
                    className="w-full rounded-full transition-all duration-500"
                    style={{ height: `${d.v ?? 0}%`, background: d.v != null ? energyColor(d.v) : "transparent", opacity: d.iso === date ? 1 : 0.55 }}
                  />
                </div>
                <span className="text-[9px] text-ink-400">{format(fromISO(d.iso), "EEEEE")}</span>
              </div>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={value}
          onChange={(e) => setEnergy(date, Number(e.target.value))}
          className="energy-slider mt-5 w-full"
          style={{ ["--fill" as string]: `${value}%`, ["--color" as string]: color }}
          aria-label="Energy level"
        />
        <div className="mt-4 rounded-2xl bg-white/[0.03] px-4 py-3">
          <div className="text-sm font-semibold" style={{ color }}>
            {msg.title}
          </div>
          <div className="mt-0.5 text-sm text-ink-200">{msg.line}</div>
        </div>
      </div>
    </Card>
  );
}
