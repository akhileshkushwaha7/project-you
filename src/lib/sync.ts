"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { useStore } from "./store";
import { COLLECTIONS, type CollectionName } from "./types";

/**
 * Local-first sync engine.
 *
 *  • Every local write marks "collection:id" dirty (see store.ts).
 *  • push → upserts dirty rows into Supabase.
 *  • pull → fetches rows whose server_updated_at > lastPulledAt (server clock),
 *           merged last-write-wins on the client `updated_at`.
 *  • Realtime postgres_changes trigger a debounced pull, so other devices update live.
 */

export const TABLES: Record<CollectionName, string> = {
  categories: "categories",
  tasks: "tasks",
  habits: "habits",
  habitLogs: "habit_logs",
  goals: "goals",
  notes: "notes",
  energy: "energy_logs",
};

const SERVER_ONLY = new Set(["user_id", "server_updated_at"]);

const toSnake = (k: string) => k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function toRow(entity: Record<string, unknown>, userId: string) {
  const row: Record<string, unknown> = { user_id: userId };
  for (const [k, v] of Object.entries(entity)) row[toSnake(k)] = v === undefined ? null : v;
  row.deleted = !!entity.deleted;
  return row;
}

function fromRow(row: Record<string, unknown>) {
  const e: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (SERVER_ONLY.has(k)) continue;
    e[toCamel(k)] = v;
  }
  // normalise timestamps so string comparison (LWW) is consistent with toISOString()
  for (const k of ["updatedAt", "createdAt"]) {
    if (typeof e[k] === "string") e[k] = new Date(e[k] as string).toISOString();
  }
  if (typeof e.time === "string") e.time = (e.time as string).slice(0, 5);
  return e;
}

export type SyncStatus = "off" | "idle" | "syncing" | "error" | "offline";
type Listener = (s: SyncStatus, err?: string) => void;
const listeners = new Set<Listener>();
let status: SyncStatus = supabase ? "idle" : "off";
let lastError: string | undefined;
export const onSyncStatus = (fn: Listener) => {
  listeners.add(fn);
  fn(status, lastError);
  return () => listeners.delete(fn);
};
const setStatus = (s: SyncStatus, err?: string) => {
  status = s;
  lastError = err;
  listeners.forEach((l) => l(s, err));
};

let running: Promise<void> | null = null;
let again = false;

export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = doSync()
    .catch((e: unknown) => {
      console.warn("[sync]", e);
      setStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "error", String((e as Error)?.message ?? e));
    })
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        void syncNow();
      }
    });
  return running;
}

async function doSync() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return setStatus("idle");
  if (typeof navigator !== "undefined" && !navigator.onLine) return setStatus("offline");
  setStatus("syncing");

  const store = useStore.getState();

  // ── First sync for this user on this device ──
  if (store.sync.userId !== user.id) {
    const remoteHasData = await hasRemoteData();
    const switchedAccount = store.sync.userId !== null;
    if (remoteHasData && (switchedAccount || !store.touched)) {
      // cloud is the source of truth; drop the local starter plan / other-account data
      store.resetAll(false);
    } else {
      // brand new account (or local edits to keep) → upload everything we have
      store.markAllDirty();
    }
    useStore.getState().setSync({ userId: user.id, lastPulledAt: null, lastPushedAt: null });
  }

  await pull();
  await push(user.id);
  setStatus("idle");
}

async function hasRemoteData() {
  for (const t of ["tasks", "habits", "goals"]) {
    const { count, error } = await supabase!.from(t).select("id", { count: "exact", head: true });
    if (error) throw error;
    if ((count ?? 0) > 0) return true;
  }
  return false;
}

async function pull() {
  const { sync, mergeRemote, setSync } = useStore.getState();
  const since = sync.lastPulledAt;
  let maxSeen = since;
  const PAGE = 1000;

  for (const c of COLLECTIONS) {
    for (let from = 0; ; from += PAGE) {
      let q = supabase!.from(TABLES[c]).select("*").order("server_updated_at", { ascending: true }).range(from, from + PAGE - 1);
      if (since) q = q.gt("server_updated_at", since);
      const { data, error } = await q;
      if (error) throw error;
      if (!data?.length) break;
      for (const r of data) if (!maxSeen || r.server_updated_at > maxSeen) maxSeen = r.server_updated_at;
      mergeRemote(c, data.map(fromRow) as never[]);
      if (data.length < PAGE) break;
    }
  }
  setSync({ lastPulledAt: maxSeen });
}

async function push(userId: string) {
  const state = useStore.getState();
  const keys = Object.keys(state.dirty);
  if (!keys.length) return;

  const byCollection = new Map<CollectionName, { key: string; stamp: string; row: Record<string, unknown> }[]>();
  for (const key of keys) {
    const idx = key.indexOf(":");
    const c = key.slice(0, idx) as CollectionName;
    const id = key.slice(idx + 1);
    const ent = state[c]?.[id] as unknown as Record<string, unknown> | undefined;
    if (!ent) continue;
    if (!byCollection.has(c)) byCollection.set(c, []);
    byCollection.get(c)!.push({ key, stamp: ent.updatedAt as string, row: toRow(ent, userId) });
  }

  for (const [c, items] of byCollection) {
    for (let i = 0; i < items.length; i += 500) {
      const chunk = items.slice(i, i + 500);
      const { error } = await supabase!.from(TABLES[c]).upsert(chunk.map((x) => x.row), { onConflict: "user_id,id" });
      if (error) throw error;
      // only clear keys that weren't edited again while we were pushing
      const now = useStore.getState();
      const done = chunk
        .filter((x) => {
          const idx = x.key.indexOf(":");
          const cur = now[c][x.key.slice(idx + 1)];
          return cur && cur.updatedAt === x.stamp;
        })
        .map((x) => x.key);
      now.clearDirty(done);
    }
  }
  useStore.getState().setSync({ lastPushedAt: new Date().toISOString() });
}

// ── Background wiring ────────────────────────────────────────
let channel: RealtimeChannel | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;
const schedule = (ms = 1200) => {
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(() => void syncNow(), ms);
};

export function startSync(userId: string) {
  if (!supabase) return () => {};
  void syncNow();

  // push shortly after any local change
  const unsub = useStore.subscribe((s, prev) => {
    if (s.dirty !== prev.dirty && Object.keys(s.dirty).length) schedule(1500);
  });

  channel = supabase.channel(`py-${userId}`);
  for (const t of Object.values(TABLES)) {
    channel.on("postgres_changes", { event: "*", schema: "public", table: t, filter: `user_id=eq.${userId}` }, () => schedule(600));
  }
  channel.subscribe();

  const onOnline = () => void syncNow();
  const onVisible = () => document.visibilityState === "visible" && void syncNow();
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisible);
  const interval = setInterval(() => void syncNow(), 60_000);

  return () => {
    unsub();
    if (channel) void supabase!.removeChannel(channel);
    channel = null;
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisible);
    clearInterval(interval);
  };
}
