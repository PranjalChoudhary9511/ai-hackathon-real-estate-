import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  // A roof + doorway arch: Every Space (dwelling)
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-7", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <path d="M7 15.5 16 8l9 7.5" stroke="var(--logo-fg, #fff)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M11 24v-5.5a5 5 0 0 1 10 0V24" stroke="#c2562f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Logo({ className, dark }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2", className)} aria-label="Every Space home">
      <LogoMark className={dark ? "text-white [--logo-fg:#0e0e10]" : "text-ink"} />
      <span className={cn("whitespace-nowrap text-[22px] font-semibold tracking-[-0.03em]", dark ? "text-white" : "text-ink")}>Every Space</span>
    </Link>
  );
}
