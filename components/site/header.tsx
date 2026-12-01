"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, MessageCircle, Plus, Search, Shield, Store, UserRound, Users, X, Heart, HousePlus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { ButtonLink } from "@/components/ui/button";
import { Avatar } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import { cn } from "@/lib/utils";
import { GuestShortlist } from "@/components/funnel/guest-shortlist";
import { useFunnel } from "@/lib/stores/funnel";
import { Logo } from "./logo";

export interface HeaderUser {
  id: string;
  name: string;
  avatar: string | null;
  roles: string[];
}

const NAV = [
  { href: "/search?mode=rent", label: "Rent" },
  { href: "/search?mode=buy", label: "Buy" },
  { href: "/workspaces", label: "Workspaces" },
  { href: "/search?mode=coliving", label: "Co-living" },
  { href: "/flatmates", label: "Flatmates" },
  { href: "/localities", label: "Localities" },
  { href: "/pricing", label: "Pricing" },
];

const TRANSPARENT_ROUTES = ["/", "/workspaces", "/sell"];

export function SiteHeader({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();
  const transparentRoute = TRANSPARENT_ROUTES.includes(pathname);
  const [scrolled, setScrolled] = useState(false);
  // The mobile menu is "open for a path": navigating away closes it without an effect.
  const [mobileFor, setMobileFor] = useState<string | null>(null);
  const mobile = mobileFor === pathname;
  const setMobile = (fn: (v: boolean) => boolean) => setMobileFor(fn(mobile) ? pathname : null);
  const [cmdk, setCmdk] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 80);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdk((v) => !v);
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const solid = !transparentRoute || scrolled || mobile;

  return (
    <>
      <header className={cn("fixed inset-x-0 top-0 z-50 transition-[background,border,color] duration-300", solid ? "border-b border-line bg-white/95 backdrop-blur-md" : "border-b border-transparent bg-transparent")}>
        <div className="container-x flex h-16 items-center gap-6 md:h-[72px]">
          <Logo dark={!solid} />
          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={cn("whitespace-nowrap rounded-full px-2.5 py-2 text-[15px] font-medium transition-colors xl:px-3", solid ? "text-ink-2 hover:bg-sand hover:text-ink" : "text-white/85 hover:bg-white/10 hover:text-white")}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => setCmdk(true)} className={cn("hidden h-10 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm md:flex lg:hidden xl:flex", solid ? "border-line text-muted hover:border-ink/30" : "border-white/30 text-white/80 hover:bg-white/10")}>
              <Search className="h-4 w-4" /> Search localities
              <kbd className={cn("ml-2 rounded px-1.5 py-0.5 text-[11px] font-semibold", solid ? "bg-sand text-ink-2" : "bg-white/15 text-white")}>⌘K</kbd>
            </button>
            <ButtonLink href={user?.roles.includes("seller") ? "/seller" : "/sell"} variant={solid ? "outline" : "glass"} size="sm" className="hidden sm:inline-flex">
              <HousePlus className="h-4 w-4" /> List property
            </ButtonLink>
            {!user && <GuestShortlist solid={solid} />}
            {user ? <UserMenu user={user} solid={solid} /> : (
              <ButtonLink
                href={`/login?next=${encodeURIComponent(pathname)}`}
                onClick={(e) => {
                  // Open in place so nobody loses the page they were on; the link still works without JS.
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  useFunnel.getState().openAuth("header");
                }}
                variant={solid ? "primary" : "light"}
                size="sm"
              >
                Log in
              </ButtonLink>
            )}
            <button className={cn("rounded-full p-2 lg:hidden", solid ? "hover:bg-sand" : "text-white hover:bg-white/10")} onClick={() => setMobile((v) => !v)} aria-label="Menu">
              {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {mobile && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line bg-white lg:hidden">
              <div className="container-x flex flex-col py-3">
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} className="rounded-lg px-2 py-3 text-lg font-medium hover:bg-sand">
                    {n.label}
                  </Link>
                ))}
                <Link href="/sell" className="rounded-lg px-2 py-3 text-lg font-medium text-terra hover:bg-sand">List your property</Link>
                <button onClick={() => { setMobileFor(null); setCmdk(true); }} className="rounded-lg px-2 py-3 text-left text-lg font-medium hover:bg-sand">Search localities</button>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
      <LocalityPalette open={cmdk} onClose={() => setCmdk(false)} />
    </>
  );
}

function UserMenu({ user, solid }: { user: HeaderUser; solid: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, []);
  const items = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/account", label: "My profile", icon: UserRound },
    { href: "/onboarding", label: "Lifestyle preferences", icon: Users },
    { href: "/dashboard/saved", label: "Saved homes", icon: Heart },
    { href: "/flatmates", label: "Find flatmates", icon: Search },
    { href: "/messages", label: "Messages", icon: MessageCircle },
    ...(user.roles.includes("seller") ? [{ href: "/seller", label: "Seller dashboard", icon: Store }] : []),
    ...(user.roles.includes("admin") ? [{ href: "/admin", label: "Verification desk", icon: Shield }] : []),
  ];
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} className={cn("flex items-center gap-1.5 rounded-full p-1 pr-2 transition", solid ? "hover:bg-sand" : "hover:bg-white/10")} aria-label="Account menu">
        <Avatar src={user.avatar} name={user.name} size={32} />
        <ChevronDown className={cn("h-4 w-4", solid ? "text-ink-2" : "text-white")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="absolute right-0 mt-2 w-64 overflow-hidden rounded-[14px] border border-line bg-white shadow-[var(--shadow-pop)]">
            <div className="border-b border-line px-4 py-3">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="text-xs text-muted">{user.roles.includes("seller") ? "Owner · Seeker" : "Home seeker"}</p>
            </div>
            <Link href="/dashboard/family" onClick={() => setOpen(false)} className="mx-2 mt-2 flex items-center gap-2 rounded-[10px] bg-terra-50 px-3 py-2.5 text-sm font-semibold text-terra-600 hover:bg-terra-50/70">
              <Plus className="h-4 w-4" /> Add member
            </Link>
            <div className="p-2">
              {items.map((i) => (
                <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink-2 hover:bg-sand hover:text-ink">
                  <i.icon className="h-4 w-4" /> {i.label}
                </Link>
              ))}
              <form action={logoutAction}>
                <button className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-ink-2 hover:bg-sand hover:text-ink">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LocalityPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const router = useRouter();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? LOCALITIES.filter((l) => l.name.toLowerCase().includes(s) || l.zone.toLowerCase().includes(s)) : LOCALITIES.slice(0, 8);
    return list.slice(0, 8);
  }, [q]);
  const close = () => {
    setQ("");
    setI(0);
    onClose();
  };
  const go = (slug: string) => {
    close();
    router.push(`/search?loc=${slug}`);
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={close} />
          <motion.div initial={{ y: -10, scale: 0.98 }} animate={{ y: 0, scale: 1 }} className="relative w-full max-w-xl overflow-hidden rounded-[16px] bg-white shadow-[var(--shadow-pop)]">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="h-5 w-5 text-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => { setQ(e.target.value); setI(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") setI((x) => Math.min(results.length - 1, x + 1));
                  if (e.key === "ArrowUp") setI((x) => Math.max(0, x - 1));
                  if (e.key === "Enter" && results[i]) go(results[i]!.slug);
                  if (e.key === "Escape") close();
                }}
                placeholder={`Search ${LOCALITIES.length} Bangalore localities…`}
                className="h-14 flex-1 bg-transparent text-base outline-none"
              />
              <kbd className="rounded bg-sand px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">esc</kbd>
            </div>
            <ul className="max-h-96 overflow-auto p-2">
              {results.map((l, idx) => (
                <li key={l.id}>
                  <button onMouseEnter={() => setI(idx)} onClick={() => go(l.slug)} className={cn("flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left", idx === i ? "bg-sand" : "")}>
                    <span>
                      <span className="font-medium">{l.name}</span>
                      <span className="ml-2 text-xs text-muted">{l.zone} Bangalore</span>
                    </span>
                    <span className="text-xs text-muted num">2BHK ~₹{(l.avg_rent_2bhk / 1000).toFixed(0)}k/mo</span>
                  </button>
                </li>
              ))}
              {!results.length && <li className="px-3 py-6 text-center text-sm text-muted">No locality matches “{q}”.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
