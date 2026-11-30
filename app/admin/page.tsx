import type { Metadata } from "next";
import { AdminDesk } from "@/components/admin/admin-desk";
import { requireRole } from "@/lib/auth";
import { adminOverview } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Verification desk" };

export default async function AdminPage() {
  await requireRole("admin", "/admin");
  const data = await adminOverview();
  return (
    <main className="min-h-screen bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="border-b border-line bg-white">
        <div className="container-x py-8">
          <p className="eyebrow">Every Space ops</p>
          <h1 className="display text-4xl md:text-5xl">Verification desk</h1>
          <p className="mt-2 text-muted">Approve listings, verify metrics on site, clear owner KYC and dispatch field agents for visits.</p>
        </div>
      </div>
      <div className="container-x pt-8">
        <AdminDesk
          queue={data.queue.map((q) => ({
            id: q.property.id, slug: q.property.slug, title: q.property.title || "Untitled", locality: q.locality, price: q.property.price, intent: q.property.intent,
            category: q.property.category, area: q.property.area_sqft, bhk: q.property.bhk, photos: q.photos, scenes: q.scenes, score: q.completeness.score,
            checks: q.completeness.checks, owner: q.owner, updated: q.property.updated_at, description: q.property.description,
          }))}
          kyc={data.kycQueue.map((k) => ({ id: k.kyc.id, name: k.kyc.full_name, profileName: k.profile?.full_name ?? "", avatar: k.profile?.avatar_url ?? null, last4: k.kyc.aadhaar_last4, pan: k.kyc.pan_masked, ref: k.kyc.ref_id, docType: k.kyc.doc_type, nameMatch: k.kyc.doc_name_match, created: k.kyc.created_at, hasDoc: !!k.kyc.doc_url }))}
          visits={data.visits.map((v) => ({ id: v.visit.id, startsAt: v.visit.starts_at, status: v.visit.status, agent: v.visit.assigned_agent, mode: v.visit.mode, property: v.property.title, slug: v.property.slug, locality: v.property.locality, seeker: v.seeker.full_name }))}
          verifiable={[...data.queue.map((q) => ({ id: q.property.id, title: `${q.property.title || "Untitled"} (in review)`, locality: q.locality })), ...data.verifiable]}
        />
      </div>
    </main>
  );
}
