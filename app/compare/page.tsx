import type { Metadata } from "next";
import { Columns3 } from "lucide-react";
import { getCompareData } from "@/lib/data/properties";
import { CompareView } from "@/components/property/compare-view";
import { Empty } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Compare" };

export default async function ComparePage(props: PageProps<"/compare">) {
  const sp = await props.searchParams;
  const ids = (typeof sp.ids === "string" ? sp.ids : "").split(",").filter(Boolean).slice(0, 4);
  const rows = await getCompareData(ids);
  return (
    <main className="pb-24 pt-16 md:pt-[72px]">
      <div className="container-x pt-10">
        <p className="eyebrow">Compare</p>
        <h1 className="display mt-2 text-5xl">Side by side, fact by fact.</h1>
        <p className="mt-2 max-w-2xl text-muted">Every verified metric lined up. The best value in each row is highlighted.</p>
        <div className="mt-10">
          {rows.length < 2 ? (
            <Empty icon={<Columns3 className="h-8 w-8" />} title="Add at least two listings to compare" body="Tap “Compare” on any listing card or property page — your picks stay in the tray at the bottom of the screen." action={<ButtonLink href="/search?mode=rent">Browse homes</ButtonLink>} />
          ) : (
            <CompareView rows={rows} />
          )}
        </div>
      </div>
    </main>
  );
}
