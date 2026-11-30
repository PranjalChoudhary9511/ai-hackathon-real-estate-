import type { Metadata } from "next";
import { NoProfileGate, SwipeDeck } from "@/components/people/swipe-deck";
import { requireUser } from "@/lib/auth";
import { getDeck, getLifestyle } from "@/lib/data/people";

export const metadata: Metadata = { title: "Find flatmates" };

export default async function FlatmatesPage() {
  const user = await requireUser("/flatmates");
  const me = await getLifestyle(user.id);
  const deck = me ? await getDeck(user, me) : null;
  return (
    <main className="bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="container-x pt-10">
        <p className="eyebrow">Flatmate matching</p>
        <h1 className="display mt-2 text-4xl md:text-6xl">
          People you&apos;d actually <em>live</em> with.
        </h1>
        <p className="mt-3 max-w-2xl text-muted">Only people who pass your dealbreakers, ranked by how your day-to-day lives fit. Swipe right to see their full profile and contact details — swipe left to pass.</p>
        <div className="mt-10">
          {deck && me ? (
            <SwipeDeck
              candidates={deck.candidates}
              defaultThreshold={deck.defaultThreshold}
              me={{ name: user.full_name, avatar: me.photos[0] ?? user.avatar_url, gender: me.traits.gender, womenOnly: me.women_only, completeness: me.completeness }}
            />
          ) : (
            <NoProfileGate />
          )}
        </div>
      </div>
    </main>
  );
}
