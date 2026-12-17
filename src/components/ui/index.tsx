"use client";

import clsx from "clsx";
import { Check, X } from "lucide-react";
import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";

export const cx = clsx;

export function Card({ className, children, as: As = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" }) {
  return (
    <As className={cx("rounded-3xl border border-white/[0.06] bg-ink-850/80 p-5 shadow-card backdrop-blur-sm", className)}>
      {children}
    </As>
  );
}

export function CardTitle({ children, action, sub }: { children: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-ink-100">{children}</h2>
        {sub && <p className="mt-0.5 text-xs text-ink-300">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Checkbox({ checked, onChange, color = "#c9a86a", size = 22, label }: { checked: boolean; onChange: () => void; color?: string; size?: number; label?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={cx(
        "grid shrink-0 place-items-center rounded-full border-2 transition-all duration-200 active:scale-90",
        checked ? "animate-pop" : "hover:border-white/40"
      )}
      style={{
        width: size,
        height: size,
        borderColor: checked ? color : "rgba(255,255,255,0.18)",
        background: checked ? color : "transparent",
      }}
    >
      <Check size={size * 0.6} strokeWidth={3.2} className={cx("text-ink-950 transition-opacity", checked ? "opacity-100" : "opacity-0")} />
    </button>
  );
}

export function ProgressBar({ pct, color = "#c9a86a", className, height = 6 }: { pct: number; color?: string; className?: string; height?: number }) {
  return (
    <div className={cx("w-full overflow-hidden rounded-full bg-white/[0.06]", className)} style={{ height }}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: `linear-gradient(90deg, ${color}aa, ${color})` }}
      />
    </div>
  );
}

export function Ring({ pct, size = 64, stroke = 6, color = "#c9a86a", children }: { pct: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * Math.min(100, pct)) / 100}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Chip({ color, children, className, onClick, active }: { color?: string; children: ReactNode; className?: string; onClick?: () => void; active?: boolean }) {
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium transition",
        onClick && "active:scale-95",
        active === false && "opacity-50 hover:opacity-80",
        className
      )}
      style={color ? { color, background: `${color}1f`, boxShadow: `inset 0 0 0 1px ${color}33` } : undefined}
    >
      {children}
    </Comp>
  );
}

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "subtle" | "danger" }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.97] disabled:opacity-50",
        variant === "primary" && "bg-accent text-ink-950 hover:bg-accent-soft",
        variant === "subtle" && "bg-white/[0.06] text-ink-100 hover:bg-white/[0.1]",
        variant === "ghost" && "text-ink-200 hover:bg-white/[0.05]",
        variant === "danger" && "bg-red-500/10 text-red-300 hover:bg-red-500/20",
        className
      )}
    />
  );
}

export function IconButton({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cx("grid h-9 w-9 place-items-center rounded-full text-ink-300 transition hover:bg-white/[0.06] hover:text-ink-100 active:scale-90", className)}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx(
        "w-full rounded-2xl border border-white/[0.07] bg-ink-900 px-4 py-3 text-[15px] text-ink-100 outline-none transition placeholder:text-ink-400 focus:border-accent/50",
        props.className
      )}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">{children}</div>;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-2xl bg-ink-900 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            "flex-1 rounded-xl px-2 py-2 text-xs font-medium transition",
            value === o.value ? "bg-ink-700 text-ink-100 shadow" : "text-ink-300 hover:text-ink-100"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Bottom sheet on phones, centered dialog on desktop. */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full animate-sheet-up flex-col rounded-t-4xl border border-white/[0.07] bg-ink-850 shadow-2xl md:max-w-lg md:animate-scale-in md:rounded-4xl">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/15 md:hidden" />
        <div className="flex items-center justify-between px-6 pb-2 pt-4">
          <h3 className="font-display text-xl text-ink-100">{title}</h3>
          <IconButton onClick={onClose} aria-label="Close">
            <X size={18} />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-4">{children}</div>
        {footer && <div className="flex gap-2 border-t border-white/[0.05] px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <div className="text-3xl">{icon}</div>
      <div className="text-sm font-medium text-ink-200">{title}</div>
      {sub && <div className="max-w-xs text-xs text-ink-400">{sub}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, action }: { eyebrow?: ReactNode; title: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4 animate-fade-up">
      <div>
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent/80">{eyebrow}</div>}
        <h1 className="font-display text-3xl leading-tight text-ink-100 md:text-4xl">{title}</h1>
      </div>
      {action}
    </header>
  );
}
