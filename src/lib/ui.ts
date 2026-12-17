"use client";

import { create } from "zustand";
import type { ISODate, Task } from "./types";

/** Ephemeral UI state (not persisted): which editor sheets are open. */
interface UIState {
  taskEditor: { open: boolean; id: string | null; defaults: Partial<Task>; occurrence: ISODate | null };
  openTask: (id: string | null, defaults?: Partial<Task>, occurrence?: ISODate | null) => void;
  closeTask: () => void;
  noteEditor: { open: boolean; id: string | null; defaults: Record<string, unknown> };
  openNote: (id: string | null, defaults?: Record<string, unknown>) => void;
  closeNote: () => void;
}

export const useUI = create<UIState>((set) => ({
  taskEditor: { open: false, id: null, defaults: {}, occurrence: null },
  openTask: (id, defaults = {}, occurrence = null) => set({ taskEditor: { open: true, id, defaults, occurrence } }),
  closeTask: () => set((s) => ({ taskEditor: { ...s.taskEditor, open: false } })),
  noteEditor: { open: false, id: null, defaults: {} },
  openNote: (id, defaults = {}) => set({ noteEditor: { open: true, id, defaults } }),
  closeNote: () => set((s) => ({ noteEditor: { ...s.noteEditor, open: false } })),
}));
