"use client";

import { useMemo } from "react";
import { alive, useStore } from "./store";

export function useCategories() {
  const categories = useStore((s) => s.categories);
  return useMemo(() => {
    const list = alive(categories).sort((a, b) => a.order - b.order);
    const byId = Object.fromEntries(list.map((c) => [c.id, c]));
    return { list, byId };
  }, [categories]);
}

export function useTasks() {
  const rec = useStore((s) => s.tasks);
  return useMemo(() => alive(rec), [rec]);
}
export function useHabits() {
  const rec = useStore((s) => s.habits);
  return useMemo(() => alive(rec).sort((a, b) => a.order - b.order), [rec]);
}
export function useGoals() {
  const rec = useStore((s) => s.goals);
  return useMemo(() => alive(rec), [rec]);
}
export function useNotes() {
  const rec = useStore((s) => s.notes);
  return useMemo(() => alive(rec).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)), [rec]);
}

/** stable color for free-text tags */
export function tagColor(tag: string) {
  const palette = ["#7aa2f7", "#bb9af7", "#6fcf97", "#f2c94c", "#f2994a", "#56ccf2", "#eb6f92", "#c9a86a"];
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}
