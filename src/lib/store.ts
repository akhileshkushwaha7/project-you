"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Category,
  CollectionName,
  Collections,
  EnergyLog,
  Goal,
  Habit,
  HabitLog,
  ISODate,
  Note,
  Task,
} from "./types";
import { COLLECTIONS } from "./types";
import { buildSeed } from "./seed";
import { nowStamp, uid } from "./dates";

type EntityOf<C extends CollectionName> = Collections[C][string];

export interface SyncMeta {
  userId: string | null;
  lastPulledAt: string | null; // server timestamp
  lastPushedAt: string | null; // local timestamp
}

interface State extends Collections {
  hydrated: boolean;
  /** true once the user changed anything (so we don't push untouched seed data over real cloud data) */
  touched: boolean;
  seeded: boolean;
  sync: SyncMeta;
  /** keys "collection:id" changed locally and not yet pushed */
  dirty: Record<string, true>;

  // generic
  upsert: <C extends CollectionName>(c: C, entity: EntityOf<C>) => void;
  patch: <C extends CollectionName>(c: C, id: string, changes: Partial<EntityOf<C>>) => void;
  remove: (c: CollectionName, id: string) => void;
  mergeRemote: (c: CollectionName, rows: EntityOf<CollectionName>[]) => void;
  setSync: (s: Partial<SyncMeta>) => void;
  markAllDirty: () => void;
  clearDirty: (keys: string[]) => void;
  resetAll: (withSeed: boolean) => void;
  /** Keep habits, goals, tasks and notes — clear check-ins, streaks, energy and completion. */
  resetProgress: () => void;

  // tasks
  addTask: (t: Partial<Task> & { title: string }) => string;
  toggleTask: (id: string, date: ISODate) => void;
  rescheduleTask: (id: string, from: ISODate, to: ISODate | null) => void;

  // habits
  addHabit: (h: Partial<Habit> & { name: string }) => string;
  toggleHabit: (habitId: string, date: ISODate) => void;

  // goals
  addGoal: (g: Partial<Goal> & { title: string; category: Goal["category"] }) => string;
  toggleSubtask: (goalId: string, subId: string) => void;

  // notes
  addNote: (n: Partial<Note>) => string;

  // energy
  setEnergy: (date: ISODate, value: number) => void;

  // categories
  addCategory: (c: Partial<Category> & { name: string; color: string }) => string;
}

const empty = (): Collections => ({
  categories: {},
  tasks: {},
  habits: {},
  habitLogs: {},
  goals: {},
  notes: {},
  energy: {},
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...empty(),
      hydrated: false,
      touched: false,
      seeded: false,
      sync: { userId: null, lastPulledAt: null, lastPushedAt: null },
      dirty: {},

      upsert: (c, entity) =>
        set((s) => ({
          touched: true,
          dirty: { ...s.dirty, [`${c}:${entity.id}`]: true },
          [c]: { ...s[c], [entity.id]: { ...entity, updatedAt: nowStamp() } },
        })),

      patch: (c, id, changes) =>
        set((s) => {
          const prev = s[c][id];
          if (!prev) return {};
          return {
            touched: true,
            dirty: { ...s.dirty, [`${c}:${id}`]: true },
            [c]: { ...s[c], [id]: { ...prev, ...changes, updatedAt: nowStamp() } },
          };
        }),

      // Soft delete (tombstone) so the deletion syncs to other devices
      remove: (c, id) =>
        set((s) => {
          const prev = s[c][id];
          if (!prev) return {};
          return {
            touched: true,
            dirty: { ...s.dirty, [`${c}:${id}`]: true },
            [c]: { ...s[c], [id]: { ...prev, deleted: true, updatedAt: nowStamp() } },
          };
        }),

      // Last-write-wins merge from the server
      mergeRemote: (c, rows) =>
        set((s) => {
          const next = { ...s[c] } as Record<string, EntityOf<CollectionName>>;
          for (const r of rows) {
            const local = next[r.id];
            if (!local || local.updatedAt <= r.updatedAt) next[r.id] = r;
          }
          return { [c]: next } as Partial<State>;
        }),

      setSync: (sync) => set((s) => ({ sync: { ...s.sync, ...sync } })),

      markAllDirty: () =>
        set((s) => {
          const dirty: Record<string, true> = {};
          for (const c of COLLECTIONS) for (const id of Object.keys(s[c])) dirty[`${c}:${id}`] = true;
          return { dirty };
        }),

      clearDirty: (keys) =>
        set((s) => {
          const dirty = { ...s.dirty };
          for (const k of keys) delete dirty[k];
          return { dirty };
        }),

      resetAll: (withSeed) =>
        set(() => ({
          ...(withSeed ? buildSeed() : empty()),
          touched: false,
          seeded: withSeed,
          dirty: {},
          sync: { userId: null, lastPulledAt: null, lastPushedAt: null },
        })),

      resetProgress: () =>
        set((s) => {
          const stamp = nowStamp();
          const dirty = { ...s.dirty };
          const tomb = <T extends { id: string; deleted?: boolean; updatedAt: string }>(c: CollectionName, rec: Record<string, T>) =>
            Object.fromEntries(
              Object.values(rec).map((x) => {
                if (x.deleted) return [x.id, x];
                dirty[`${c}:${x.id}`] = true;
                return [x.id, { ...x, deleted: true, updatedAt: stamp }];
              })
            ) as Record<string, T>;
          const goals = Object.fromEntries(
            Object.values(s.goals).map((g) => {
              dirty[`goals:${g.id}`] = true;
              return [g.id, { ...g, current: 0, subtasks: g.subtasks.map((x) => ({ ...x, done: false })), updatedAt: stamp }];
            })
          );
          const tasks = Object.fromEntries(
            Object.values(s.tasks).map((t) => {
              dirty[`tasks:${t.id}`] = true;
              return [t.id, { ...t, done: false, completedDates: [], updatedAt: stamp }];
            })
          );
          return { habitLogs: tomb("habitLogs", s.habitLogs), energy: tomb("energy", s.energy), goals, tasks, dirty, touched: true };
        }),

      // ── tasks ──────────────────────────────────────────
      addTask: (t) => {
        const id = uid();
        get().upsert("tasks", {
          categoryId: null,
          tags: [],
          date: null,
          time: null,
          period: "morning",
          priority: "medium",
          recurrence: "none",
          done: false,
          completedDates: [],
          skippedDates: [],
          isEvent: false,
          notes: "",
          goalId: null,
          updatedAt: nowStamp(),
          ...t,
          id,
        });
        return id;
      },

      toggleTask: (id, date) => {
        const t = get().tasks[id];
        if (!t) return;
        if (t.recurrence === "none") {
          get().patch("tasks", id, { done: !t.done });
        } else {
          const has = t.completedDates.includes(date);
          get().patch("tasks", id, {
            completedDates: has ? t.completedDates.filter((x) => x !== date) : [...t.completedDates, date],
          });
        }
        // Manual goals linked to a task get a +1 when a one-off task is completed
        const goal = t.goalId ? get().goals[t.goalId] : null;
        if (goal && goal.mode === "manual" && t.recurrence === "none") {
          const delta = t.done ? -1 : 1;
          get().patch("goals", goal.id, { current: Math.max(0, goal.current + delta) });
        }
      },

      rescheduleTask: (id, from, to) => {
        const t = get().tasks[id];
        if (!t) return;
        if (t.recurrence === "none") {
          get().patch("tasks", id, { date: to });
        } else if (to) {
          // move a single occurrence: skip it in the series and create a one-off copy
          get().patch("tasks", id, { skippedDates: [...t.skippedDates, from] });
          get().addTask({
            ...t,
            recurrence: "none",
            date: to,
            done: false,
            completedDates: [],
            skippedDates: [],
          } as Partial<Task> & { title: string });
        }
      },

      // ── habits ─────────────────────────────────────────
      addHabit: (h) => {
        const id = uid();
        const order = Object.values(get().habits).length;
        get().upsert("habits", {
          icon: "✨",
          color: "#c9a86a",
          days: [],
          archived: false,
          order,
          categoryId: null,
          updatedAt: nowStamp(),
          ...h,
          id,
        });
        return id;
      },

      toggleHabit: (habitId, date) => {
        const id = `${habitId}_${date}`;
        const prev = get().habitLogs[id];
        const log: HabitLog = {
          id,
          habitId,
          date,
          done: !(prev && prev.done && !prev.deleted),
          updatedAt: nowStamp(),
        };
        get().upsert("habitLogs", log);
      },

      // ── goals ──────────────────────────────────────────
      addGoal: (g) => {
        const id = uid();
        get().upsert("goals", {
          year: new Date().getFullYear(),
          mode: "manual",
          current: 0,
          target: 10,
          unit: "",
          deadline: null,
          habitId: null,
          subtasks: [],
          icon: "🎯",
          updatedAt: nowStamp(),
          ...g,
          id,
        });
        return id;
      },

      toggleSubtask: (goalId, subId) => {
        const g = get().goals[goalId];
        if (!g) return;
        get().patch("goals", goalId, {
          subtasks: g.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
        });
      },

      // ── notes ──────────────────────────────────────────
      addNote: (n) => {
        const id = uid();
        get().upsert("notes", {
          title: "",
          body: "",
          date: null,
          goalId: null,
          taskId: null,
          pinned: false,
          createdAt: nowStamp(),
          updatedAt: nowStamp(),
          ...n,
          id,
        });
        return id;
      },

      setEnergy: (date, value) => {
        const e: EnergyLog = { id: date, date, value, updatedAt: nowStamp() };
        get().upsert("energy", e);
      },

      addCategory: (c) => {
        const id = uid();
        get().upsert("categories", {
          order: Object.values(get().categories).length,
          updatedAt: nowStamp(),
          ...c,
          id,
        });
        return id;
      },
    }),
    {
      name: "project-you:v1",
      // v2 = fresh start: the old demo history is replaced by the clean starter plan (see migrateToFreshStart)
      // v3 = starter items get fixed ids so file sync matches them across devices (see adoptStarterIds)
      version: 3,
      migrate: (persisted, version) => {
        if (version < 2) return migrateToFreshStart(persisted as Persisted) as unknown as State;
        if (version < 3) return adoptStarterIds(persisted as Persisted) as unknown as State;
        return persisted as State;
      },
      storage: createJSONStorage(() => localStorage),
      // hydrate explicitly on the client (see hydrateStore) — avoids SSR mismatches
      skipHydration: true,
      partialize: (s) => ({
        ...Object.fromEntries(COLLECTIONS.map((c) => [c, s[c]])),
        touched: s.touched,
        seeded: s.seeded,
        sync: s.sync,
        dirty: s.dirty,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && !state.seeded && Object.keys(state.tasks).length === 0 && Object.keys(state.habits).length === 0) {
          useStore.setState({ ...buildSeed(), seeded: true, touched: false });
        }
        useStore.setState({ hydrated: true });
      },
    }
  )
);

type Persisted = Collections & { sync?: SyncMeta; dirty?: Record<string, true> };

/**
 * One-time move from v1 (demo data with fake history) to a clean start.
 * Old records become tombstones (so a synced cloud copy is cleared too),
 * then the zeroed starter plan is added.
 */
function migrateToFreshStart(old: Persisted) {
  const stamp = nowStamp();
  const dirty: Record<string, true> = {};
  const fresh = buildSeed();
  const synced = !!old.sync?.userId; // never signed in → nothing in the cloud to clear
  const next = {} as Collections;
  for (const c of COLLECTIONS) {
    const rec: Record<string, EntityOf<CollectionName>> = {};
    for (const x of (synced ? Object.values(old[c] ?? {}) : []) as EntityOf<CollectionName>[]) {
      rec[x.id] = x.deleted ? x : { ...x, deleted: true, updatedAt: stamp };
      dirty[`${c}:${x.id}`] = true;
    }
    for (const x of Object.values(fresh[c]) as EntityOf<CollectionName>[]) {
      rec[x.id] = x;
      dirty[`${c}:${x.id}`] = true;
    }
    (next as unknown as Record<string, unknown>)[c] = rec;
  }
  return { ...next, seeded: true, touched: true, dirty, sync: old.sync ?? { userId: null, lastPulledAt: null, lastPushedAt: null } };
}

/**
 * v2 → v3: starter categories/habits/goals were created with random ids on each device.
 * Give them the fixed starter ids (matched by name) and rewrite every reference,
 * keeping all check-ins, tasks and notes made since the fresh start.
 */
function adoptStarterIds(old: Persisted): Persisted {
  const fresh = buildSeed();
  const build = <T extends { id: string; deleted?: boolean }>(oldRec: Record<string, T>, freshRec: Record<string, T>, key: (x: T) => string) => {
    const map: Record<string, string> = {};
    const used = new Set<string>();
    const byKey = new Map(Object.values(freshRec).map((f) => [key(f), f.id]));
    for (const x of Object.values(oldRec ?? {})) {
      const target = byKey.get(key(x));
      // first live match only; never clobber an item that already has the fixed id
      if (x.deleted || !target || used.has(target) || oldRec[target]) continue;
      map[x.id] = target;
      used.add(target);
    }
    return map;
  };
  const catMap = build(old.categories, fresh.categories, (c) => c.name);
  const habitMap = build(old.habits, fresh.habits, (h) => h.name);
  const goalMap = build(old.goals, fresh.goals, (g) => g.title);
  const re = (m: Record<string, string>, id: string | null) => (id && m[id]) || id;
  const rekey = <T extends { id: string }>(rec: Record<string, T>, fix: (x: T) => T) =>
    Object.fromEntries(Object.values(rec ?? {}).map((x) => { const y = fix(x); return [y.id, y]; })) as Record<string, T>;

  const next: Persisted = {
    ...old,
    categories: rekey(old.categories, (c) => ({ ...c, id: re(catMap, c.id)! })),
    habits: rekey(old.habits, (h) => ({ ...h, id: re(habitMap, h.id)!, categoryId: re(catMap, h.categoryId) })),
    habitLogs: rekey(old.habitLogs, (l) => {
      const habitId = re(habitMap, l.habitId)!;
      return { ...l, habitId, id: `${habitId}_${l.date}` };
    }),
    goals: rekey(old.goals, (g) => ({ ...g, id: re(goalMap, g.id)!, habitId: re(habitMap, g.habitId) })),
    tasks: rekey(old.tasks, (t) => ({ ...t, categoryId: re(catMap, t.categoryId), goalId: re(goalMap, t.goalId) })),
    notes: rekey(old.notes, (n) => ({ ...n, goalId: re(goalMap, n.goalId) })),
    energy: old.energy ?? {},
  };
  const dirty: Record<string, true> = {};
  for (const c of COLLECTIONS) for (const id of Object.keys(next[c])) dirty[`${c}:${id}`] = true;
  return { ...next, dirty };
}

/** Call once on the client: loads localStorage, sets up the starter plan on first open. */
let hydrating: Promise<void> | null = null;
export function hydrateStore() {
  if (!hydrating) hydrating = Promise.resolve(useStore.persist.rehydrate());
  return hydrating;
}

// ── Selectors / helpers ─────────────────────────────────────
export const alive = <T extends { deleted?: boolean }>(rec: Record<string, T>): T[] =>
  Object.values(rec).filter((x) => !x.deleted);
