import type { Metadata } from "next";
import { CloudCheck, Home, Pencil, Users } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Ring } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import { requireUser } from "@/lib/auth";
import { db, supabaseReady } from "@/lib/db";
import { getLifestyle } from "@/lib/data/people";
import { OPT } from "@/lib/profile/schema";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "Profile" };

const label = (list: readonly (readonly [string, string])[], v: unknown) => list.find((x) => x[0] === v)?.[1];
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function AccountPage() {
  const user = await requireUser("/dashboard/account");
  const [lp, listings, family, cloud] = await Promise.all([
    getLifestyle(user.id),
    user.roles.includes("seller") ? db.select("properties", { eq: { owner_id: user.id } }) : Promise.resolve([]),
    db.select("family_members", { eq: { owner_id: user.id } }),
    supabaseReady(),
  ]);

  const t = lp?.traits ?? {};
  const rows: [string, string | undefined][] = lp
    ? [
        ["Work or study", [label(OPT.occupation, t.occupation), t.company_or_college].filter(Boolean).join(" · ") || undefined],
        ["Diet", label(OPT.diet, t.diet)],
        ["Sleep", label(OPT.sleep, t.sleep)],
        ["Budget", lp.budget_max > 0 ? `${inr(lp.budget_min)} – ${inr(lp.budget_max)} / month` : undefined],
        ["Areas", lp.preferred_localities.map((s) => LOCALITIES.find((l) => l.slug === s)?.name).filter(Boolean).join(", ") || undefined],
        ["Move-in", lp.move_in_date ? new Date(lp.move_in_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : undefined],
        ["Looking for a flatmate", lp.looking_for_flatmate ? "Yes" : "No"],
      ]
    : [];

  return (
    <div>
      <p className="eyebrow">Your details</p>
      <h2 className="display mt-1 text-4xl">Profile</h2>
      <p className="mt-2 max-w-2xl text-muted">Change your logo, website and details any time. Everything here is saved to your account, so it&apos;s waiting for you every time you log in.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <AccountForm
          initial={{
            name: user.full_name,
            email: user.email ?? "",
            phone: user.phone ?? "",
            avatar: user.avatar_url,
            company: user.company ?? "",
            website: user.website ?? "",
            city: user.city ?? "",
            about: user.about ?? "",
          }}
          roles={user.roles}
          kyc={user.kyc_status}
          since={user.created_at}
        />

        <aside className="space-y-5">
          <section className="rounded-[16px] border border-line bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">Lifestyle profile</h3>
                <p className="mt-0.5 text-sm text-muted">{lp ? "What you told us about how you live." : "Not filled in yet — it powers flatmate matches and your fit score."}</p>
              </div>
              <Ring value={lp?.completeness ?? 0} size={52} />
            </div>
            {rows.length > 0 && (
              <dl className="mt-4 divide-y divide-line text-sm">
                {rows.map(([k, val]) => (
                  <div key={k} className="flex justify-between gap-4 py-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-medium">{val ?? <span className="font-normal text-muted">—</span>}</dd>
                  </div>
                ))}
              </dl>
            )}
            {lp?.bio && <p className="mt-3 rounded-[10px] bg-sand/60 p-3 text-sm text-ink-2">{lp.bio}</p>}
            <ButtonLink href="/onboarding" variant="outline" className="mt-4 w-full"><Pencil className="h-4 w-4" /> {lp ? "Edit lifestyle profile" : "Fill in lifestyle profile"}</ButtonLink>
          </section>

          <section className="rounded-[16px] border border-line bg-white p-5">
            <h3 className="text-lg font-semibold">Your space</h3>
            <ul className="mt-3 space-y-1 text-sm">
              {user.roles.includes("seller") && (
                <li><Link href="/seller" className="flex items-center justify-between rounded-[8px] px-2 py-2 hover:bg-sand"><span className="flex items-center gap-2"><Home className="h-4 w-4 text-muted" /> My listings</span><span className="num font-semibold">{listings.length}</span></Link></li>
              )}
              <li><Link href="/dashboard/family" className="flex items-center justify-between rounded-[8px] px-2 py-2 hover:bg-sand"><span className="flex items-center gap-2"><Users className="h-4 w-4 text-muted" /> Family members</span><span className="num font-semibold">{family.length}</span></Link></li>
            </ul>
          </section>

          <p className="flex items-center gap-2 px-1 text-xs text-muted">
            <CloudCheck className="h-4 w-4 text-cubbon" />
            {cloud ? "Saved securely in your Every Space cloud account." : "Saved to your account on this device."}
          </p>
        </aside>
      </div>
    </div>
  );
}
