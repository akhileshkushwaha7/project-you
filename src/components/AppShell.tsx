"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Target, Repeat, NotebookPen, Sun, Plus, Settings } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { cx } from "./ui";
import { SyncBadge } from "./SyncBadge";
import { useUI } from "@/lib/ui";
import { hydrateStore, useStore } from "@/lib/store";
import { TaskEditor } from "./tasks/TaskEditor";
import { NoteEditor } from "./notes/NoteEditor";
import { currentPeriod, todayISO } from "@/lib/dates";

const NAV = [
  { href: "/", label: "Today", icon: Sun },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/habits", label: "Habits", icon: Repeat },
  { href: "/notes", label: "Notes", icon: NotebookPen },
];

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-2xl bg-gradient-to-br from-accent-soft to-accent-dim font-display text-lg text-ink-950 shadow-glow">
        Y
      </div>
      <div className="leading-tight">
        <div className="font-display text-[17px] text-ink-100">Project You</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400">life planner</div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const openTask = useUI((s) => s.openTask);
  const hydrated = useStore((s) => s.hydrated);
  useEffect(() => {
    void hydrateStore();
  }, []);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  if (path.startsWith("/login")) return <>{children}</>;

  const quickAdd = () => openTask(null, { date: todayISO(), period: currentPeriod() });

  return (
    <div className="min-h-dvh">
      {/* ── Desktop sidebar ── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.05] bg-ink-900/70 px-4 py-6 backdrop-blur-xl lg:flex">
        <div className="px-2">
          <Logo />
        </div>
        <button
          onClick={quickAdd}
          className="mx-1 mt-8 flex items-center justify-center gap-2 rounded-2xl bg-accent py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-accent-soft active:scale-[0.98]"
        >
          <Plus size={16} strokeWidth={2.5} /> New task
        </button>
        <nav className="mt-6 flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition",
                isActive(href) ? "bg-white/[0.07] text-ink-100" : "text-ink-300 hover:bg-white/[0.04] hover:text-ink-100"
              )}
            >
              <Icon size={18} className={isActive(href) ? "text-accent" : ""} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 px-1">
          <Link
            href="/settings"
            className={cx(
              "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition",
              isActive("/settings") ? "bg-white/[0.07] text-ink-100" : "text-ink-300 hover:bg-white/[0.04] hover:text-ink-100"
            )}
          >
            <Settings size={18} /> Settings
          </Link>
          <div className="px-2">
            <SyncBadge />
          </div>
        </div>
      </aside>

      {/* ── Mobile top bar ── */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.04] bg-ink-950/75 px-5 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <SyncBadge compact />
          <Link href="/settings" aria-label="Settings" className="grid h-9 w-9 place-items-center rounded-full text-ink-300 hover:bg-white/5">
            <Settings size={18} />
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-32 pt-6 sm:px-6 lg:pb-12 lg:pl-[18rem] lg:pr-8 lg:pt-10">
        {hydrated ? children : <LoadingSkeleton />}
      </main>

      {/* ── Mobile bottom nav ── */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.06] bg-ink-900/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-1.5">
          {NAV.slice(0, 2).map((n) => (
            <NavBtn key={n.href} {...n} active={isActive(n.href)} />
          ))}
          <button
            onClick={quickAdd}
            aria-label="Add task"
            className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-accent text-ink-950 shadow-glow transition active:scale-90"
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>
          {NAV.slice(2).map((n) => (
            <NavBtn key={n.href} {...n} active={isActive(n.href)} />
          ))}
        </div>
      </nav>

      <TaskEditor />
      <NoteEditor />
    </div>
  );
}

function NavBtn({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Sun; active: boolean }) {
  return (
    <Link href={href} className={cx("flex w-14 flex-col items-center gap-0.5 py-1.5 text-[10px] font-medium transition", active ? "text-accent" : "text-ink-400")}>
      <Icon size={21} strokeWidth={active ? 2.2 : 1.8} />
      {label}
    </Link>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-white/[0.04]" />
      <div className="h-40 animate-pulse rounded-3xl bg-white/[0.03]" />
      <div className="h-64 animate-pulse rounded-3xl bg-white/[0.03]" />
    </div>
  );
}
