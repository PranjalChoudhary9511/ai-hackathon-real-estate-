"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

/* ── Badge ── */
const tones = {
  neutral: "bg-sand text-ink-2",
  ink: "bg-ink text-white",
  terra: "bg-terra-50 text-terra-600",
  green: "bg-cubbon-50 text-cubbon",
  amber: "bg-marigold-50 text-[#9a6a00]",
  sky: "bg-sky-50 text-sky",
  red: "bg-danger-50 text-danger",
  glass: "bg-white/90 text-ink backdrop-blur",
} as const;
export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none", tones[tone], className)}>{children}</span>;
}

/* ── Inputs ── */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input
    ref={ref}
    className={cn("h-11 w-full rounded-[8px] border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 outline-none transition focus:border-ink focus:ring-4 focus:ring-ink/5", className)}
    {...p}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea
    ref={ref}
    className={cn("min-h-24 w-full rounded-[8px] border border-line bg-white px-3.5 py-3 text-[15px] text-ink placeholder:text-muted/70 outline-none transition focus:border-ink focus:ring-4 focus:ring-ink/5", className)}
    {...p}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...p }, ref) => (
  <select
    ref={ref}
    className={cn("h-11 w-full appearance-none rounded-[8px] border border-line bg-white bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236b6b73%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:14px] bg-[right_12px_center] bg-no-repeat px-3.5 pr-9 text-[15px] text-ink outline-none focus:border-ink", className)}
    {...p}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export function Label({ children, className, htmlFor }: { children: React.ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-[13px] font-semibold text-ink-2", className)}>
      {children}
    </label>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/* ── Chip (toggle pill) ── */
export function Chip({ active, onClick, children, className, type = "button" }: { active?: boolean; onClick?: () => void; children: React.ReactNode; className?: string; type?: "button" | "submit" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors duration-150",
        active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:border-ink/40",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ── Switch ── */
export function Switch({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; id?: string }) {
  return (
    <button type="button" id={id} role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="group inline-flex items-center gap-2.5">
      <span className={cn("relative h-6 w-10 rounded-full transition-colors", checked ? "bg-ink" : "bg-line")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
      {label && <span className="text-sm text-ink-2">{label}</span>}
    </button>
  );
}

/* ── Modal / Sheet ── */
export function Modal({ open, onClose, children, className, title }: { open: boolean; onClose: () => void; children: React.ReactNode; className?: string; title?: string }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
            className={cn("relative max-h-[92vh] w-full overflow-auto rounded-t-[20px] bg-white shadow-[var(--shadow-pop)] sm:max-w-lg sm:rounded-[16px]", className)}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-5 py-4">
                <h3 className="text-lg font-semibold">{title}</h3>
                <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-sand">
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Tabs (simple, controlled) ── */
export function Tabs<T extends string>({ tabs, value, onChange, className, dark }: { tabs: { id: T; label: React.ReactNode }[]; value: T; onChange: (v: T) => void; className?: string; dark?: boolean }) {
  return (
    <div className={cn("inline-flex rounded-full p-1", dark ? "bg-white/10" : "bg-sand", className)} role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
            value === t.id ? (dark ? "text-ink" : "text-white") : dark ? "text-white/80 hover:text-white" : "text-ink-2 hover:text-ink",
          )}
        >
          {value === t.id && <motion.span layoutId={`tab-${tabs.map((x) => x.id).join("")}`} className={cn("absolute inset-0 rounded-full", dark ? "bg-white" : "bg-ink")} transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ── Progress ring ── */
export function Ring({ value, size = 56, stroke = 5, className, label }: { value: number; size?: number; stroke?: number; className?: string; label?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = value >= 90 ? "#2e6b52" : value >= 75 ? "#c2562f" : "#e8a317";
  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e6e3de" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={tone} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * Math.min(100, value)) / 100 }} transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }} />
      </svg>
      <span className="absolute text-[13px] font-semibold num">{label ?? `${Math.round(value)}%`}</span>
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-line bg-sand/50 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-muted">{icon}</div>}
      <p className="text-lg font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({ src, name, size = 40, className }: { src?: string | null; name: string; size?: number; className?: string }) {
  const init = name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />
  ) : (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-terra-50 font-semibold text-terra-600", className)} style={{ width: size, height: size, fontSize: size * 0.38 }}>
      {init}
    </span>
  );
}
