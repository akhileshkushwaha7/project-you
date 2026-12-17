"use client";

import { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ArrowDownToLine, ArrowUpFromLine, Check, Info } from "lucide-react";
import { readMeta, receiveFromOtherDevice, sendToOtherDevice, type FileSyncMeta, type MergeSummary } from "@/lib/fileSync";
import { Button, Card, CardTitle } from "./ui";

const ago = (iso: string | null) => (iso ? `${formatDistanceToNow(new Date(iso))} ago` : "never");

export function FileSyncCard() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<FileSyncMeta>({ lastSent: null, lastReceived: null });
  const [result, setResult] = useState<{ ok: true; s: MergeSummary } | { ok: false; msg: string } | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => setMeta(readMeta()), []);

  const send = async () => {
    setResult(null);
    const r = await sendToOtherDevice();
    if (r !== "cancelled") {
      setSent(true);
      setMeta(readMeta());
    }
  };

  const receive = async (file: File) => {
    setSent(false);
    try {
      const s = await receiveFromOtherDevice(file);
      setResult({ ok: true, s });
    } catch (e) {
      setResult({ ok: false, msg: (e as Error).message });
    }
    setMeta(readMeta());
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <Card>
      <CardTitle sub="Keep your phone and laptop matched — no account needed">Sync between devices</CardTitle>

      <ol className="mb-4 space-y-1.5 text-sm text-ink-300">
        <li>
          <b className="text-ink-100">1.</b> On the device with your latest changes, tap <b className="text-ink-100">Send</b> and AirDrop / message / email the file to your other device.
        </li>
        <li>
          <b className="text-ink-100">2.</b> On the other device, tap <b className="text-ink-100">Receive</b> and pick that file.
        </li>
        <li>
          <b className="text-ink-100">3.</b> Changed things on both? Send back the other way too — the newest edit of each item wins.
        </li>
      </ol>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={send}>
          <ArrowUpFromLine size={16} /> Send
        </Button>
        <Button variant="subtle" onClick={() => fileRef.current?.click()}>
          <ArrowDownToLine size={16} /> Receive
        </Button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && receive(e.target.files[0])} />
      </div>

      <div className="mt-3 flex justify-between text-xs text-ink-400">
        <span>Last sent: {ago(meta.lastSent)}</span>
        <span>Last received: {ago(meta.lastReceived)}</span>
      </div>

      {sent && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-ink-200">
          <Info size={16} className="mt-0.5 shrink-0 text-accent" />
          <span>File ready. Now open Project You on your other device → Settings → Receive, and choose it.</span>
        </div>
      )}
      {result?.ok && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
          <Check size={16} className="mt-0.5 shrink-0 text-emerald-300" />
          <span>
            Synced{result.s.fileDate && ` (file from ${ago(result.s.fileDate)})`}:{" "}
            {result.s.added + result.s.updated + result.s.deleted === 0
              ? "this device was already up to date."
              : [
                  result.s.added && `${result.s.added} new`,
                  result.s.updated && `${result.s.updated} updated`,
                  result.s.deleted && `${result.s.deleted} deleted`,
                ]
                  .filter(Boolean)
                  .join(", ") + "."}
          </span>
        </div>
      )}
      {result && !result.ok && <div className="mt-4 rounded-2xl bg-red-400/10 px-4 py-3 text-sm text-red-200">{result.msg}</div>}
    </Card>
  );
}
