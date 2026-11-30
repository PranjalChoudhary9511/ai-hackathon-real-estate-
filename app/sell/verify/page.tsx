import { BadgeCheck, Clock } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { KycFlow } from "@/components/seller/kyc-flow";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Verify you're the owner" };

export default async function VerifyPage() {
  const user = await requireUser("/sell/verify");
  const latest = (await db.select("kyc_verifications", { eq: { user_id: user.id }, order: { col: "created_at", asc: false }, limit: 1 }))[0];

  return (
    <main className="min-h-screen bg-sand/50 pb-24 pt-24 md:pt-[104px]">
      <div className="container-x max-w-3xl">
        <p className="eyebrow">Owner verification</p>
        <h1 className="display mt-2 text-5xl md:text-6xl">Prove it’s yours — once.</h1>
        <p className="mt-3 max-w-xl text-muted">Every owner on Every Space is verified. It’s how buyers know there’s no broker on the other side. We keep only the last 4 digits of your Aadhaar.</p>

        {user.kyc_status === "verified" ? (
          <div className="mt-10 rounded-[20px] border border-line bg-white p-8">
            <div className="flex items-center gap-3 text-cubbon">
              <BadgeCheck className="h-8 w-8" />
              <p className="text-2xl font-semibold">You’re a verified owner</p>
            </div>
            {latest && (
              <p className="mt-3 text-sm text-muted">
                Aadhaar ••••{latest.aadhaar_last4} · Ref {latest.ref_id}
                {latest.doc_type ? ` · ${latest.doc_type} on file` : ""}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/sell/new">Create a listing</ButtonLink>
              <ButtonLink href="/seller" variant="outline">
                Seller dashboard
              </ButtonLink>
            </div>
          </div>
        ) : user.kyc_status === "pending" ? (
          <div className="mt-10 rounded-[20px] border border-line bg-white p-8">
            <div className="flex items-center gap-3 text-[#9a6a00]">
              <Clock className="h-7 w-7" />
              <p className="text-2xl font-semibold">Under review by our verification desk</p>
            </div>
            <p className="mt-3 text-muted">The name on your ownership document didn’t match your Aadhaar automatically, so a person is checking it (usually within a few hours). You can start drafting your listing meanwhile — it goes live after both checks.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/sell/new">Start drafting</ButtonLink>
            </div>
            <div className="mt-10 border-t border-line pt-8">
              <p className="mb-4 font-semibold">Re-submit with a different document</p>
              <KycFlow defaultName={user.full_name} />
            </div>
          </div>
        ) : (
          <div className="mt-10">
            <KycFlow defaultName={user.full_name} />
          </div>
        )}
      </div>
    </main>
  );
}
