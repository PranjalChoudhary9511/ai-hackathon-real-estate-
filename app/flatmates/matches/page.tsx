import { BadgeCheck, Heart, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Empty, Ring } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { LikedGrid } from "@/components/people/liked-grid";
import { getLiked, getMatches } from "@/lib/data/people";
import { relativeDays } from "@/lib/utils";

export const metadata: Metadata = { title: "Your matches" };

export default async function MatchesPage() {
  const user = await requireUser("/flatmates/matches");
  const [matches, liked] = await Promise.all([getMatches(user), getLiked(user)]);
  return (
    <main className="bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="container-x pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Flatmate matching</p>
            <h1 className="display mt-2 text-4xl md:text-6xl">Your matches</h1>
          </div>
          <ButtonLink href="/flatmates" variant="accent">
            <Heart className="h-4 w-4" /> Keep swiping
          </ButtonLink>
        </div>
        <div className="mt-10">
          {matches.length === 0 ? (
            <Empty icon={<Heart className="h-8 w-8" />} title="No matches yet" body="Like a few people — when they like you back, they show up here and chat opens." action={<ButtonLink href="/flatmates">Start swiping</ButtonLink>} />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {matches.map(({ match, other, conversationId, last }) => (
                <Link key={match.id} href={conversationId ? `/messages/${conversationId}` : "/messages"} className="group overflow-hidden rounded-[16px] border border-line bg-white transition hover:shadow-[var(--shadow-hover)]">
                  <div className="relative aspect-[4/3] bg-sand">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {other.avatar && <img src={other.avatar} alt={other.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />}
                    <div className="absolute right-3 top-3 rounded-full bg-white/95 p-0.5">
                      <Ring value={match.score} size={48} stroke={4} />
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="flex items-center gap-1.5 font-semibold">
                      {other.name} {other.verified && <BadgeCheck className="h-4 w-4 text-cubbon" />}
                    </p>
                    <p className="text-xs text-muted">Matched {relativeDays(match.created_at)}</p>
                    <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
                      <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-terra" />
                      <span className="line-clamp-2">{last ? `${last.mine ? "You: " : ""}${last.body}` : "Say hi 👋"}</span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {liked.length > 0 && (
          <section className="mt-16">
            <p className="eyebrow">Right swipes</p>
            <h2 className="display mt-1 text-3xl md:text-4xl">People you liked · {liked.length}</h2>
            <p className="mt-1 text-sm text-muted">Tap anyone to see their full profile and contact details.</p>
            <div className="mt-6">
              <LikedGrid people={liked} />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
