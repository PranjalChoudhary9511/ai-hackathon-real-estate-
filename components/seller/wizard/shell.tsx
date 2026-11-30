import { Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { Badge, Ring } from "@/components/ui/primitives";
import { WIZARD_STEPS } from "@/lib/data/seller";
import type { Property } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXAMPLES: Record<number, { title: string; tips: string[]; example?: [string, string][] }> = {
  1: {
    title: "Pick the closest match",
    tips: ["Renting a room in a flat you live in? Choose Co-living.", "Leasing a floor to a company? Choose Office · Lease.", "Under-construction project? Mark it as a new launch on step 3."],
    example: [["Intent", "Rent"], ["Type", "Apartment"]],
  },
  2: {
    title: "Pin the gate, not the area",
    tips: ["Drag the pin to your building's entrance — buyers use it for commute times.", "Your exact flat number is never shown publicly.", "We use the pin for the 3D neighbourhood view and walk times."],
    example: [["Locality", "HSR Layout"], ["Address", "27th Main, Sector 2"]],
  },
  3: {
    title: "Honest numbers rank higher",
    tips: ["Price within ±10% of the locality average gets 2× more visit requests.", "Karnataka's Rent Act caps deposits at 3 months — listings at ≤3 get a ‘Fair deposit’ badge.", "Mention what's NOT included too (e.g. ‘no covered parking’)."],
    example: [["Rent", "₹38,000 / mo"], ["Deposit", "3 months"], ["Maintenance", "₹3,200 / mo"]],
  },
  4: {
    title: "This is where you win trust",
    tips: ["Water and power are the top two questions tenants ask in Bangalore.", "Answer ‘No’ honestly — hidden issues are the #1 reason deals fall through.", "Our field team verifies these on a quick visit; verified answers show a green tick."],
    example: [["Water", "Cauvery + Borewell · 24 hrs"], ["Power cuts", "2 / month · full DG backup"], ["Pets", "Allowed"]],
  },
  5: {
    title: "Shoot in daylight, landscape",
    tips: ["One photo per room minimum: living, kitchen, every bedroom, every bathroom.", "Use your phone's panorama / photo-sphere mode for 360° — stand in the centre of the room.", "Our AI tags rooms and flags dark or blurry shots before buyers see them."],
  },
  6: {
    title: "Open slots you'll actually keep",
    tips: ["Two evening slots + weekend mornings get the most bookings.", "Seekers can only book inside these windows — no surprise calls.", "Owners who confirm within 4 hours get a ‘Responsive’ badge."],
    example: [["Sat", "10:00 – 13:00"], ["Tue, Thu", "18:00 – 20:00"]],
  },
  7: {
    title: "What happens next",
    tips: ["Our verification desk reviews your listing (usually within a few hours).", "A field agent may visit to verify water, power and photos.", "Once live, re-confirm availability every 14 days with one tap."],
  },
};

export function WizardShell({ property, step, score, children }: { property: Property; step: number; score: number; children: React.ReactNode }) {
  const ex = EXAMPLES[step]!;
  return (
    <main className="min-h-screen bg-sand/50 pb-24 pt-16 md:pt-[72px]">
      <div className="sticky top-16 z-30 border-b border-line bg-white/95 backdrop-blur md:top-[72px]">
        <div className="container-x flex items-center gap-4 py-3">
          <Link href="/seller" className="rounded-full p-1.5 hover:bg-sand" aria-label="Exit wizard">
            <X className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{property.title || "New listing"}</p>
            <p className="text-xs text-muted">
              Step {step} of 7 · {WIZARD_STEPS[step - 1]!.title}
            </p>
          </div>
          {property.status === "rejected" && <Badge tone="red">Needs changes</Badge>}
          {property.status === "pending_review" && <Badge tone="amber">In review</Badge>}
          {property.status === "live" && <Badge tone="green">Live</Badge>}
          <Ring value={score} size={44} stroke={4} />
        </div>
        <div className="container-x pb-3">
          <ol className="grid grid-cols-7 gap-1.5">
            {WIZARD_STEPS.map((s) => (
              <li key={s.n}>
                <Link href={`/sell/new/${property.id}/${s.n}`} className="group block" aria-current={s.n === step ? "step" : undefined}>
                  <span className={cn("block h-1.5 rounded-full transition-colors", s.n < step ? "bg-ink" : s.n === step ? "bg-terra" : "bg-line group-hover:bg-ink/30")} />
                  <span className={cn("mt-1.5 hidden text-[11px] font-medium md:block", s.n === step ? "text-ink" : "text-muted")}>{s.short}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="container-x grid gap-8 pt-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {property.status === "rejected" && property.reject_reason && (
            <p className="mb-6 rounded-[12px] border border-danger/20 bg-danger-50 px-4 py-3 text-sm text-danger">
              <strong>Verification desk:</strong> {property.reject_reason}
            </p>
          )}
          {children}
        </div>
        <aside className="lg:sticky lg:top-[180px] lg:self-start">
          <div className="rounded-[16px] border border-line bg-white p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-terra">
              <Lightbulb className="h-4 w-4" /> Live example
            </p>
            <p className="mt-2 text-lg font-semibold">{ex.title}</p>
            {ex.example && (
              <dl className="mt-4 divide-y divide-line rounded-[10px] bg-sand/70 px-3">
                {ex.example.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 py-2 text-sm">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <ul className="mt-4 space-y-2.5 text-sm text-ink-2">
              {ex.tips.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );
}
