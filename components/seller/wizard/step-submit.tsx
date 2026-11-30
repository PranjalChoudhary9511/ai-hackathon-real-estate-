"use client";

import { ArrowLeft, CheckCircle2, CircleDashed, ExternalLink, PartyPopper, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitListingAction } from "@/app/actions/seller";
import { Button, ButtonLink, buttonVariants } from "@/components/ui/button";
import { Badge, Ring } from "@/components/ui/primitives";
import type { Property } from "@/lib/types";
import { CATEGORY_LABEL, cn, INTENT_LABEL, priceLabel } from "@/lib/utils";
import { StepCard } from "./nav";

export function StepSubmit({ property, checks, score, locality, counts }: { property: Property; checks: { label: string; ok: boolean }[]; score: number; locality: string; counts: { photos: number; scenes: number; metrics: number; metricsTotal: number; slots: number } }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(property.status === "pending_review");
  const router = useRouter();

  if (done || property.status === "live")
    return (
      <StepCard title={property.status === "live" ? "Your listing is live" : "Submitted for verification"}>
        <div className="flex flex-col items-center py-6 text-center">
          <PartyPopper className="h-12 w-12 text-terra" />
          <p className="mt-4 max-w-md text-muted">
            {property.status === "live"
              ? "Buyers can see it now. Keep it fresh by re-confirming availability every 14 days."
              : "Our verification desk will review your listing — usually within a few hours. We'll notify you when it's live. You can still edit anything."}
          </p>
          {property.status !== "live" && <p className="mt-3 max-w-md rounded-[10px] bg-sand px-4 py-2.5 text-xs text-ink-2">Demo tip: log in as the <b>Verification desk</b> (one-click on the login page) and approve it from /admin to see it go live.</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/seller">Go to seller dashboard</ButtonLink>
            <ButtonLink href={`/property/${property.slug}`} variant="outline" target="_blank">
              Preview as buyer <ExternalLink className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </StepCard>
    );

  return (
    <StepCard title="Preview & submit" subtitle="Here's what buyers will see. Check it, then send it to our verification desk.">
      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div className="overflow-hidden rounded-[16px] border border-line">
          <div className="aspect-[4/3] bg-sand">
            {property.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={property.cover_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center text-sm text-muted">No cover photo yet</div>
            )}
          </div>
          <div className="p-4">
            <div className="flex flex-wrap gap-1.5">
              <Badge>{INTENT_LABEL[property.intent]}</Badge>
              <Badge>{CATEGORY_LABEL[property.category]}</Badge>
            </div>
            <p className="mt-2 text-lg font-semibold">{property.title || "Untitled"}</p>
            <p className="text-sm text-muted">{property.address || locality}</p>
            <p className="mt-2 font-semibold num">{property.price > 0 ? priceLabel(property) : "No price yet"}</p>
            <p className="mt-3 line-clamp-4 text-sm text-ink-2">{property.description || "No description yet."}</p>
          </div>
        </div>
        <div>
          <div className="flex items-center gap-4">
            <Ring value={score} size={72} stroke={6} />
            <div>
              <p className="font-semibold">Listing quality</p>
              <p className="text-sm text-muted">{score >= 85 ? "Excellent — ready to impress" : score >= 60 ? "Good — a few things would help" : "Add more to stand out"}</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2">
            {checks.map((c) => (
              <li key={c.label} className={cn("flex items-start gap-2 text-sm", c.ok ? "text-ink-2" : "text-muted")}>
                {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cubbon" /> : <CircleDashed className="mt-0.5 h-4 w-4 shrink-0" />} {c.label}
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-2 gap-2 text-sm">
            {[
              ["Photos", counts.photos],
              ["360° scenes", counts.scenes],
              ["Metrics", `${counts.metrics}/${counts.metricsTotal}`],
              ["Visit windows", counts.slots],
            ].map(([k, v]) => (
              <div key={k as string} className="rounded-[10px] bg-sand/70 px-3 py-2">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-semibold num">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {error && <p className="mt-6 rounded-[10px] bg-danger-50 px-4 py-3 text-sm text-danger">{error}</p>}
      <div className="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 rounded-[16px] border border-line bg-white p-3 sm:flex-row sm:items-center">
        <Link href={`/sell/new/${property.id}/6`} className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <div className="flex flex-col gap-2 sm:flex-row">
          <ButtonLink href={`/property/${property.slug}`} variant="outline" target="_blank">
            Preview as buyer <ExternalLink className="h-4 w-4" />
          </ButtonLink>
          <Button
            variant="accent"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await submitListingAction(property.id);
                if (r.error) setError(r.error);
                else {
                  setDone(true);
                  router.refresh();
                }
              })
            }
          >
            {pending ? "Submitting…" : "Submit for verification"} <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </StepCard>
  );
}
