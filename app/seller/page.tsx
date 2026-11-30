import { BadgeCheck, CalendarClock, Eye, FilePlus2, Home, Hourglass, MessageCircle, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { startListingAction } from "@/app/actions/seller";
import { ListingsTable } from "@/components/seller/listings-table";
import { SellerChart } from "@/components/seller/seller-chart";
import { VisitsInbox } from "@/components/seller/visits-inbox";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Badge, Empty } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { sellerOverview } from "@/lib/data/seller";
import { visitsForOwner } from "@/lib/data/visits";
import { relativeDays } from "@/lib/utils";

export const metadata: Metadata = { title: "Seller dashboard" };

export default async function SellerDashboard() {
  const user = await requireUser("/seller");
  if (!user.roles.includes("seller") && !user.roles.includes("admin")) {
    return (
      <main className="container-x pb-24 pt-28">
        <Empty icon={<ShieldAlert className="h-8 w-8" />} title="Verify to start listing" body="Seller tools unlock after a two-minute owner verification." action={<ButtonLink href="/sell/verify">Verify now</ButtonLink>} />
      </main>
    );
  }
  const [{ listings, leads, totals }, visits] = await Promise.all([sellerOverview(user.id), visitsForOwner(user.id)]);
  const upcoming = visits.filter((v) => v.visit.status !== "cancelled" && v.visit.status !== "completed").sort((a, b) => a.visit.starts_at.localeCompare(b.visit.starts_at));
  const past = visits.filter((v) => v.visit.status === "completed" || v.visit.status === "cancelled").slice(-6).reverse();

  const kpis = [
    { label: "Live listings", value: totals.live, icon: Home },
    { label: "In review", value: totals.pending, icon: Hourglass },
    { label: "Total views", value: totals.views.toLocaleString("en-IN"), icon: Eye },
    { label: "Visit requests", value: totals.visits, icon: CalendarClock, accent: totals.visits > 0 },
    { label: "Leads (chats)", value: totals.leads, icon: MessageCircle },
  ];

  return (
    <main className="bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="border-b border-line bg-white">
        <div className="container-x flex flex-col gap-5 py-8 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatar_url} name={user.full_name} size={56} />
            <div>
              <p className="eyebrow flex items-center gap-2">
                Seller dashboard
                {user.kyc_status === "verified" ? (
                  <Badge tone="green">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified owner
                  </Badge>
                ) : (
                  <Badge tone="amber">KYC {user.kyc_status}</Badge>
                )}
              </p>
              <h1 className="display text-4xl md:text-5xl">Your listings</h1>
            </div>
          </div>
          <form action={startListingAction}>
            <Button size="lg">
              <FilePlus2 className="h-5 w-5" /> New listing
            </Button>
          </form>
        </div>
      </div>

      <div className="container-x space-y-8 pt-8">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {kpis.map((k) => (
            <div key={k.label} className={k.accent ? "rounded-[16px] bg-ink p-5 text-white" : "rounded-[16px] border border-line bg-white p-5"}>
              <k.icon className={k.accent ? "h-5 w-5 text-terra" : "h-5 w-5 text-muted"} />
              <p className="mt-3 text-3xl font-semibold num">{k.value}</p>
              <p className={k.accent ? "text-sm text-white/70" : "text-sm text-muted"}>{k.label}</p>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-xl font-semibold">Listings</h2>
            <p className="text-xs text-muted">Live listings auto-hide 14 days after you last confirmed them.</p>
          </div>
          {listings.length ? (
            <ListingsTable
              rows={listings.map((l) => ({
                id: l.property.id, slug: l.property.slug, title: l.property.title || "Untitled draft", status: l.property.status, locality: l.locality, photo: l.photo,
                price: l.property.price, intent: l.property.intent, category: l.property.category, views: l.property.view_count, visits: l.visits,
                pendingVisits: l.pendingVisits, leads: l.leads, completeness: l.completeness, lastConfirmed: l.property.last_confirmed_at, step: l.property.wizard_step,
                rejectReason: l.property.reject_reason, verified: !!l.property.verified_at,
              }))}
            />
          ) : (
            <Empty title="No listings yet" body="Create your first listing — it takes about 10 minutes." action={<form action={startListingAction}><Button>Start listing</Button></form>} />
          )}
        </section>

        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section>
            <h2 className="mb-3 text-xl font-semibold">Visit requests</h2>
            <VisitsInbox
              upcoming={upcoming.map((v) => ({ id: v.visit.id, startsAt: v.visit.starts_at, proposedAt: v.visit.proposed_at, status: v.visit.status, mode: v.visit.mode, party: v.visit.party_size, notes: v.visit.notes, agent: v.visit.assigned_agent, property: v.property.title, slug: v.property.slug, photo: v.property.photo, seeker: v.seeker.full_name, avatar: v.seeker.avatar_url }))}
              past={past.map((v) => ({ id: v.visit.id, startsAt: v.visit.starts_at, status: v.visit.status, property: v.property.title, seeker: v.seeker.full_name }))}
            />
          </section>
          <section className="space-y-8">
            <div>
              <h2 className="mb-3 text-xl font-semibold">Leads</h2>
              {leads.length ? (
                <ul className="divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-white">
                  {leads.slice(0, 8).map((l) => (
                    <li key={l.id}>
                      <Link href={`/messages/${l.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand/60">
                        <Avatar src={l.avatar} name={l.name} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{l.name}</p>
                          <p className="truncate text-xs text-muted">{l.property}</p>
                        </div>
                        <span className="text-xs text-muted">{relativeDays(l.at)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-[16px] border border-dashed border-line bg-white p-6 text-sm text-muted">Chats from seekers will appear here. Your number stays private until you choose to share it.</p>
              )}
            </div>
            <div>
              <h2 className="mb-3 text-xl font-semibold">Views vs visit requests</h2>
              <div className="rounded-[16px] border border-line bg-white p-4">
                <SellerChart data={listings.filter((l) => l.property.status !== "draft").slice(0, 8).map((l) => ({ name: (l.property.title || "Draft").split("·")[0]!.trim().slice(0, 18), views: l.property.view_count, visits: l.visits }))} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
