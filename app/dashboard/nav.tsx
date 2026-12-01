"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/saved", label: "Saved" },
  { href: "/dashboard/visits", label: "Visits" },
  { href: "/dashboard/family", label: "Family" },
  { href: "/flatmates/matches", label: "Matches" },
  { href: "/messages", label: "Messages" },
  { href: "/dashboard/account", label: "Profile" },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav className="-mb-px flex gap-6 overflow-x-auto no-scrollbar">
      {TABS.map((t) => {
        const active = t.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={cn("whitespace-nowrap border-b-2 pb-3 text-[15px] font-medium transition-colors", active ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
