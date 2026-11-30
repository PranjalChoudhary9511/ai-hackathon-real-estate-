import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { ListingCard } from "@/components/property/listing-card";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { getFavoriteCards } from "@/lib/data/properties";

export const metadata: Metadata = { title: "Saved homes" };

export default async function SavedPage() {
  const user = await requireUser("/dashboard/saved");
  const cards = await getFavoriteCards(user.id);
  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <h2 className="display text-4xl">Your shortlist</h2>
        {cards.length >= 2 && <p className="text-sm text-muted">Tip: tap “Compare” on 2–4 homes to see them side by side.</p>}
      </div>
      {cards.length ? (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((c) => <ListingCard key={c.id} card={c} saved />)}
        </div>
      ) : (
        <Empty icon={<Heart className="h-8 w-8" />} title="Nothing saved yet" body="Tap the heart on any listing to build a shortlist." action={<ButtonLink href="/search?mode=rent">Start exploring</ButtonLink>} />
      )}
    </div>
  );
}
