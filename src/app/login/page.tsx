"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { supabase, isCloudEnabled } from "@/lib/supabase";
import { Button, Input } from "@/components/ui";
import { Logo } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

  const google = async () => {
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) {
      setMsg({ tone: "err", text: error.message });
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !email) return;
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
        if (error) throw error;
        setMsg({ tone: "ok", text: "Check your inbox — we sent you a sign-in link." });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          // first time? create the account
          if (error.message.toLowerCase().includes("invalid login")) {
            const { data, error: e2 } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
            if (e2) throw e2;
            if (!data.session) setMsg({ tone: "ok", text: "Account created. Confirm your email, then sign in." });
          } else throw error;
        }
      }
    } catch (err) {
      setMsg({ tone: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="mb-8 inline-flex items-center gap-1 text-xs text-ink-400 hover:text-ink-100">
          <ArrowLeft size={14} /> Back to app
        </Link>
        <Logo />
        <h1 className="mt-8 font-display text-4xl leading-tight text-ink-100">Your greatest project.</h1>
        <p className="mt-2 text-sm text-ink-300">Sign in to sync your plans, habits and goals across your phone and laptop.</p>

        {!isCloudEnabled ? (
          <div className="mt-8 rounded-3xl border border-orange-300/20 bg-orange-300/5 p-5 text-sm text-orange-100/90">
            Cloud sync isn&apos;t configured yet. Add <code className="text-accent">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code className="text-accent">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code> (see README). Your data is safely stored on this device meanwhile.
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <Button variant="subtle" className="w-full py-3" onClick={google} disabled={busy}>
              <GoogleIcon /> Continue with Google
            </Button>
            <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-ink-500">
              <span className="h-px flex-1 bg-white/[0.06]" /> or <span className="h-px flex-1 bg-white/[0.06]" />
            </div>
            <form onSubmit={submit} className="space-y-3">
              <Input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              {mode === "password" && (
                <Input type="password" required minLength={6} autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
              )}
              <Button type="submit" className="w-full py-3" disabled={busy}>
                <Mail size={16} /> {mode === "magic" ? "Email me a magic link" : "Sign in / Sign up"}
              </Button>
            </form>
            <button onClick={() => setMode(mode === "magic" ? "password" : "magic")} className="w-full text-center text-xs text-ink-400 hover:text-accent">
              {mode === "magic" ? "Use a password instead" : "Use a magic link instead"}
            </button>
            {msg && <div className={msg.tone === "ok" ? "rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200" : "rounded-2xl bg-red-400/10 px-4 py-3 text-sm text-red-200"}>{msg.text}</div>}
          </div>
        )}
        <Link href="/" className="mt-8 block text-center text-xs text-ink-400 hover:text-ink-100">
          Continue without an account →
        </Link>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
