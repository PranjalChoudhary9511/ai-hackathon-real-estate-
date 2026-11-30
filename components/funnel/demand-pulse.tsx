import { Activity, BadgeCheck, CalendarCheck2, Eye, Heart, PiggyBank } from "lucide-react";
import type { Property } from "@/lib/types";
import { daysAgo, formatINR, isCommercial } from "@/lib/utils";

/**
 * Honest social proof + loss-aversion framing for the listing page.
 * Every number is real (views, favorites, visit bookings); a signal only
 * appears when it's meaningful, and nothing is a countdown or an invented count.
 */
export function DemandPulse({
  property: p,
  saves,
  upcomingVisits,
  requestsThisWeek,
}: {
  property: Property;
  saves: number;
  upcomingVisits: number;
  requestsThisWeek: number;
}) {
  const confirmed = daysAgo(p.last_confirmed_at);
  const commercial = isCommercial(p.category);
  // Bangalore brokers typically charge one month's rent on rentals and 1–2% on sales.
  const brokerage = p.intent === "sale" ? p.price * 0.01 : commercial ? p.price * (p.category === "coworking" ? 0 : 2) : p.price;

  const signals = [
    upcomingVisits >= 2 && { icon: CalendarCheck2, text: <><b>{upcomingVisits} visits</b> booked for the next 7 days</>, hot: true },
    requestsThisWeek >= 2 && upcomingVisits < 2 && { icon: Activity, text: <><b>{requestsThisWeek} visit requests</b> this week</>, hot: true },
    saves >= 2 && { icon: Heart, text: <>On <b>{saves} shortlists</b></> },
    p.view_count >= 50 && { icon: Eye, text: <>Viewed <b>{p.view_count.toLocaleString("en-IN")} times</b> since listing</> },
    confirmed !== null && confirmed <= 3 && { icon: BadgeCheck, text: <>Owner confirmed it&apos;s available <b>{confirmed === 0 ? "today" : `${confirmed}d ago`}</b></> },
  ].filter(Boolean) as { icon: typeof Eye; text: React.ReactNode; hot?: boolean }[];

  const hot = upcomingVisits >= 3 || requestsThisWeek >= 3;

  return (
    <div>
      {brokerage > 0 && (
        <div className="flex items-start gap-3 rounded-[12px] bg-cubbon-50 p-3.5">
          <PiggyBank className="mt-0.5 h-5 w-5 shrink-0 text-cubbon" />
          <p className="text-sm text-ink-2">
            You keep <b className="text-cubbon num">~{formatINR(brokerage, { compact: true })}</b> — what a broker would usually charge for this {p.intent === "sale" ? "sale" : "lease"}. Here it&apos;s ₹0.
          </p>
        </div>
      )}
      {signals.length > 0 && (
        <>
          <p className="mt-3.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            {hot && <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-terra opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-terra" /></span>}
            {hot ? "In demand" : "Interest in this home"}
          </p>
          <ul className="mt-2 space-y-1.5">
            {signals.slice(0, 3).map((s, i) => (
              <li key={i} className="flex items-center gap-2.5 text-sm text-ink-2">
                <s.icon className={s.hot ? "h-4 w-4 text-terra" : "h-4 w-4 text-muted"} /> <span>{s.text}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
