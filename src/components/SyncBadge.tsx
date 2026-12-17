"use client";

import { Cloud, CloudOff, HardDrive, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { onSyncStatus, type SyncStatus } from "@/lib/sync";
import { useAuth } from "./AuthProvider";
import { isCloudEnabled } from "@/lib/supabase";
import { cx } from "./ui";

export function SyncBadge({ compact }: { compact?: boolean }) {
  const { session } = useAuth();
  const [status, setStatus] = useState<SyncStatus>("off");
  useEffect(() => {
    const off = onSyncStatus((s) => setStatus(s));
    return () => {
      off();
    };
  }, []);

  let icon = <HardDrive size={14} />;
  let label = "On this device";
  let tone = "text-ink-300";
  if (isCloudEnabled && session) {
    if (status === "syncing") {
      icon = <Loader2 size={14} className="animate-spin" />;
      label = "Syncing…";
    } else if (status === "error") {
      icon = <AlertTriangle size={14} />;
      label = "Sync issue";
      tone = "text-orange-300";
    } else if (status === "offline") {
      icon = <CloudOff size={14} />;
      label = "Offline · saved locally";
    } else {
      icon = <Cloud size={14} />;
      label = "Synced";
      tone = "text-emerald-300/90";
    }
  } else if (isCloudEnabled) {
    label = "Sign in to sync";
  }

  return (
    <Link
      href={isCloudEnabled && !session ? "/login" : "/settings"}
      className={cx("inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium transition hover:bg-white/[0.08]", tone)}
      title={label}
    >
      {icon}
      {!compact && <span>{label}</span>}
    </Link>
  );
}
