"use client";

import { useStore } from "./store";
import { COLLECTIONS, type CollectionName } from "./types";

/**
 * Manual device-to-device sync with a file — no cloud involved.
 *
 * "Send" writes every record (including deletion markers) to a JSON file.
 * "Receive" merges a file into this device: for each item the newer edit wins,
 * so doing it in both directions leaves both devices identical.
 */

const FORMAT_VERSION = 2; // v2 = after the fresh-start reset; v1 files hold the old demo data
const META_KEY = "project-you:file-sync";

export interface FileSyncMeta {
  lastSent: string | null;
  lastReceived: string | null;
}

export interface MergeSummary {
  added: number;
  updated: number;
  deleted: number;
  unchanged: number;
  fileDate: string | null;
}

export function readMeta(): FileSyncMeta {
  try {
    return { lastSent: null, lastReceived: null, ...JSON.parse(localStorage.getItem(META_KEY) ?? "{}") };
  } catch {
    return { lastSent: null, lastReceived: null };
  }
}

function writeMeta(patch: Partial<FileSyncMeta>) {
  localStorage.setItem(META_KEY, JSON.stringify({ ...readMeta(), ...patch }));
}

function buildFile(): File {
  const s = useStore.getState();
  const data = Object.fromEntries(COLLECTIONS.map((c) => [c, s[c]]));
  const now = new Date();
  const body = JSON.stringify({ app: "project-you", version: FORMAT_VERSION, exportedAt: now.toISOString(), data });
  const stamp = now.toISOString().slice(0, 16).replace("T", "_").replace(":", "-");
  return new File([body], `project-you-${stamp}.json`, { type: "application/json" });
}

/** Opens the share sheet (AirDrop, Messages, Mail, Drive…) where supported, otherwise downloads the file. */
export async function sendToOtherDevice(): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = buildFile();
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (isTouch && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "Project You sync" });
      writeMeta({ lastSent: new Date().toISOString() });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
      // fall through to a plain download
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  writeMeta({ lastSent: new Date().toISOString() });
  return "downloaded";
}

/** Equal apart from the edit time? (e.g. the same starter habit created on two devices) */
function sameContent(a: object, b: object) {
  const strip = (o: object) => JSON.stringify(Object.entries(o).filter(([k]) => k !== "updatedAt").sort(([x], [y]) => x.localeCompare(y)));
  return strip(a) === strip(b);
}

/** Merge a file from another device into this one (newer edit wins, item by item). */
export async function receiveFromOtherDevice(file: File): Promise<MergeSummary> {
  let json: { app?: string; version?: number; exportedAt?: string; data?: Record<string, Record<string, { id: string; updatedAt: string; deleted?: boolean }>> };
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't a Project You sync file.");
  }
  if (json.app !== "project-you" || !json.data) throw new Error("That file isn't a Project You sync file.");
  if ((json.version ?? 1) < FORMAT_VERSION) {
    throw new Error("This file is from before your fresh start (it holds the old demo data), so it wasn't imported.");
  }

  const state = useStore.getState();
  const summary: MergeSummary = { added: 0, updated: 0, deleted: 0, unchanged: 0, fileDate: json.exportedAt ?? null };

  for (const c of COLLECTIONS) {
    const incoming = Object.values(json.data[c] ?? {});
    const local = state[c] as Record<string, { updatedAt: string; deleted?: boolean }>;
    for (const r of incoming) {
      const mine = local[r.id];
      if (!mine) {
        if (!r.deleted) summary.added++;
      } else if (mine.updatedAt < r.updatedAt) {
        if (r.deleted && !mine.deleted) summary.deleted++;
        else if (sameContent(mine, r)) summary.unchanged++;
        else summary.updated++;
      } else summary.unchanged++;
    }
    state.mergeRemote(c as CollectionName, incoming as never[]);
  }

  useStore.setState({ touched: true });
  writeMeta({ lastReceived: new Date().toISOString() });
  return summary;
}
