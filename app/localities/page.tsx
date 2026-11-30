import type { Metadata } from "next";
import { LocalityGrid } from "@/components/landing/locality-grid";
import { SplitWords } from "@/components/landing/motion";
import { LOCALITIES } from "@/data/localities";

export const metadata: Metadata = {
  title: "Bangalore localities",
  description: `Rent, price per sq ft, metro access, flood risk, water and power scores for ${LOCALITIES.length} Bangalore localities.`,
};

export default function LocalitiesPage() {
  return (
    <main className="pb-24 pt-16 md:pt-[72px]">
      <section className="border-b border-line bg-sand">
        <div className="container-x py-16 md:py-20">
          <p className="eyebrow">Bangalore, mapped</p>
          <SplitWords as="h1" inView={false} text="70 neighbourhoods. *Honest* numbers." className="mt-3 max-w-3xl text-[48px] md:text-[80px]" />
          <p className="mt-4 max-w-2xl text-[17px] text-muted">Average 2 BHK rent, price per square foot, the nearest metro, flood history, and how reliable water and power really are — before you shortlist a single flat.</p>
        </div>
      </section>
      <div className="container-x pt-10">
        <LocalityGrid localities={LOCALITIES} />
      </div>
    </main>
  );
}
