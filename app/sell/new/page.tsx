import { ArrowRight, FilePlus2, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { startListingAction } from "@/app/actions/seller";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { WIZARD_STEPS } from "@/lib/data/seller";
import { relativeDays } from "@/lib/utils";

export const metadata: Metadata = { title: "New listing" };

export default async function NewListingPage() {
  const user = await requireUser("/sell/new");
  if (user.kyc_status === "none" && !user.roles.includes("admin")) redirect("/sell/verify");
  const drafts = (await db.select("properties", { eq: { owner_id: user.id }, order: { col: "updated_at", asc: false } })).filter((p) => p.status === "draft" || p.status === "rejected");

  return (
    <main className="min-h-screen bg-sand/50 pb-24 pt-24 md:pt-[104px]">
      <div className="container-x max-w-3xl">
        <p className="eyebrow">New listing</p>
        <h1 className="display mt-2 text-5xl md:text-6xl">What are we listing today?</h1>
        <p className="mt-3 text-muted">Seven short steps. Everything autosaves — leave any time and pick up where you stopped.</p>

        <form action={startListingAction} className="mt-10">
          <Button size="lg" className="w-full justify-between sm:w-auto">
            <span className="flex items-center gap-2">
              <FilePlus2 className="h-5 w-5" /> Start a new listing
            </span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        {drafts.length > 0 && (
          <div className="mt-12">
            <p className="mb-3 text-sm font-semibold text-ink-2">Continue where you left off</p>
            <ul className="divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-white">
              {drafts.map((d) => (
                <li key={d.id}>
                  <Link href={`/sell/new/${d.id}/${Math.min(7, Math.max(1, d.wizard_step))}`} className="flex items-center gap-4 px-5 py-4 hover:bg-sand/60">
                    <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-sand">
                      {d.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={d.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Pencil className="h-5 w-5 text-muted" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{d.title || "Untitled draft"}</p>
                      <p className="text-xs text-muted">
                        Step {d.wizard_step} of 7 · {WIZARD_STEPS[Math.min(6, Math.max(0, d.wizard_step - 1))]!.title} · edited {relativeDays(d.updated_at)}
                      </p>
                    </div>
                    {d.status === "rejected" ? <Badge tone="red">Needs changes</Badge> : <Badge>Draft</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
