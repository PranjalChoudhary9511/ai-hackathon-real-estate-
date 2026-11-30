import Link from "next/link";
import { LOCALITIES, ZONES } from "@/data/localities";
import { Logo } from "./logo";

const COLS = [
  { title: "Find", links: [["Homes to rent", "/search?mode=rent"], ["Homes to buy", "/search?mode=buy"], ["Offices & coworking", "/workspaces"], ["Co-living & PGs", "/search?mode=coliving"], ["Flatmates", "/flatmates"], ["Compare", "/compare"]] },
  { title: "Owners", links: [["List a property", "/sell"], ["Get verified", "/sell/verify"], ["Owner plans", "/pricing"], ["Seller dashboard", "/seller"], ["How verification works", "/how-it-works#verification"]] },
  { title: "Every Space", links: [["How it works", "/how-it-works"], ["Pricing", "/pricing"], ["Localities", "/localities"], ["Visit booking", "/how-it-works#visits"], ["Trust & safety", "/how-it-works#trust"]] },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-night text-white/80">
      <div className="container-x py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div>
            <Logo dark />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Every home, fully seen. Verified data, 360° tours and zero brokers — built for Bangalore.
            </p>
            <p className="mt-6 text-xs text-white/40">Never pay a token amount before you visit. Every Space never asks for money over chat.</p>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-white/40">{c.title}</p>
              <ul className="space-y-2.5">
                {c.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href!} className="text-sm text-white/75 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-white/10 pt-10">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.14em] text-white/40">All Bangalore localities</p>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-6">
            {ZONES.map((z) => (
              <div key={z}>
                <p className="mb-3 text-sm font-semibold text-white">{z === "ORR" ? "ORR & South-East" : `${z} Bangalore`}</p>
                <ul className="space-y-1.5">
                  {LOCALITIES.filter((l) => l.zone === z).map((l) => (
                    <li key={l.id}>
                      <Link href={`/localities/${l.slug}`} className="text-[13px] text-white/55 hover:text-white">
                        {l.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 md:flex-row md:items-center md:justify-between">
          <p>© 2026 Every Space Technologies · Bengaluru, Karnataka · A hackathon build</p>
          <p>Panoramas: Poly Haven (CC0) · Photos: Unsplash · Map data © OpenStreetMap contributors</p>
        </div>
      </div>
    </footer>
  );
}
