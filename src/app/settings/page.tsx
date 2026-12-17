"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, RefreshCw, RotateCcw, Trash2, Plus, Smartphone } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCategories } from "@/lib/hooks";
import { syncNow } from "@/lib/sync";
import { isCloudEnabled } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { SyncBadge } from "@/components/SyncBadge";
import { FileSyncCard } from "@/components/FileSyncCard";
import { Button, Card, CardTitle, Input, PageHeader } from "@/components/ui";

const SWATCHES = ["#7aa2f7", "#c9a86a", "#bb9af7", "#6fcf97", "#f2c94c", "#eb6f92", "#56ccf2", "#f2994a"];

export default function SettingsPage() {
  const { session, signOut } = useAuth();
  const { list: cats } = useCategories();
  const { addCategory, patch, remove, resetAll, resetProgress } = useStore.getState();
  const [newCat, setNewCat] = useState("");

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Preferences" title="Settings" />
      <div className="stagger space-y-6">
        {!session && <FileSyncCard />}

        <Card>
          <CardTitle action={<SyncBadge />}>{isCloudEnabled ? "Account & cloud sync" : "Storage"}</CardTitle>
          {!isCloudEnabled ? (
            <p className="text-sm text-ink-300">
              Your data is saved on this device — nothing is stored in the cloud. Use <b className="text-ink-100">Sync between devices</b> below to keep your phone and laptop matched.
            </p>
          ) : session ? (
            <div className="space-y-4">
              <div className="text-sm text-ink-300">
                Signed in as <span className="text-ink-100">{session.user.email}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="subtle" onClick={() => void syncNow()}>
                  <RefreshCw size={16} /> Sync now
                </Button>
                <Button variant="ghost" onClick={() => void signOut()}>
                  <LogOut size={16} /> Sign out
                </Button>
              </div>
              <p className="text-xs text-ink-400">Changes save instantly on this device and sync in the background. Works offline — syncs when you reconnect.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-ink-300">Sign in with email or Google to back up your data and keep your phone and laptop in sync.</p>
              <Link href="/login">
                <Button>
                  <LogIn size={16} /> Sign in
                </Button>
              </Link>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle sub="Used for tasks and habits">Categories</CardTitle>
          <div className="space-y-2">
            {cats.map((c) => (
              <div key={c.id} className="flex items-center gap-2">
                <div className="flex gap-1">
                  {SWATCHES.map((s) => (
                    <button
                      key={s}
                      aria-label={`Color ${s}`}
                      onClick={() => patch("categories", c.id, { color: s })}
                      className="h-5 w-5 rounded-full transition hover:scale-110"
                      style={{ background: s, outline: c.color === s ? "2px solid white" : "none", outlineOffset: 2 }}
                    />
                  ))}
                </div>
                <input
                  value={c.name}
                  onChange={(e) => patch("categories", c.id, { name: e.target.value })}
                  className="min-w-0 flex-1 rounded-xl bg-transparent px-2 py-1.5 text-sm outline-none focus:bg-ink-900"
                  style={{ color: c.color }}
                />
                <button onClick={() => remove("categories", c.id)} className="p-1.5 text-ink-400 hover:text-red-300" aria-label={`Delete ${c.name}`}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCat.trim()) return;
              addCategory({ name: newCat.trim(), color: SWATCHES[cats.length % SWATCHES.length] });
              setNewCat("");
            }}
          >
            <Input placeholder="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} className="py-2 text-sm" />
            <Button variant="subtle" type="submit">
              <Plus size={16} />
            </Button>
          </form>
        </Card>

        <Card>
          <CardTitle>Install on your phone</CardTitle>
          <div className="flex gap-3 text-sm text-ink-300">
            <Smartphone size={18} className="mt-0.5 shrink-0 text-accent" />
            <div>
              <b className="text-ink-100">iPhone:</b> open in Safari → Share → <i>Add to Home Screen</i>.<br />
              <b className="text-ink-100">Android:</b> open in Chrome → ⋮ menu → <i>Install app</i>.
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle sub="Tip: a file you Send is also a full backup — keep one somewhere safe each week">Your data</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                if (confirm("Reset all progress to zero? Your habits, goals, tasks and notes stay — streaks, check-ins, energy and completions are cleared.")) resetProgress();
              }}
            >
              <RotateCcw size={16} /> Reset progress
            </Button>
            {!session && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (confirm("Replace everything on this device with the starter plan (default habits and goals, all at zero)?")) resetAll(true);
                  }}
                >
                  <RotateCcw size={16} /> Reset to starter plan
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (confirm("Start fresh? This clears all data on this device.")) {
                      resetAll(false);
                      useStore.setState({ seeded: true });
                    }
                  }}
                >
                  <Trash2 size={16} /> Start fresh
                </Button>
              </>
            )}
          </div>
          {session && <p className="mt-3 text-xs text-ink-400">Reset options are hidden while signed in, so you never wipe your cloud data by accident.</p>}
        </Card>
      </div>
    </div>
  );
}
