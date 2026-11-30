import { BadgeCheck, Home, MessageCircle, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Badge, Empty } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { listConversations } from "@/lib/data/messages";
import { cn, relativeDays } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser("/messages");
  const items = await listConversations(user);
  return (
    <main className="bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="container-x max-w-4xl pt-10">
        <p className="eyebrow">Inbox</p>
        <h1 className="display mt-2 text-4xl md:text-6xl">Messages</h1>
        <p className="mt-2 text-sm text-muted">Talk to owners and flatmates directly. Your number stays private until you both choose to share it.</p>
        <div className="mt-8 overflow-hidden rounded-[16px] border border-line bg-white">
          {items.length === 0 ? (
            <div className="p-6">
              <Empty icon={<MessageCircle className="h-8 w-8" />} title="No conversations yet" body="Message an owner from any listing, or match with a flatmate to start chatting." action={<div className="flex gap-2"><ButtonLink href="/search?mode=rent" size="sm">Browse homes</ButtonLink><ButtonLink href="/flatmates" size="sm" variant="outline">Find flatmates</ButtonLink></div>} />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((c) => (
                <li key={c.id}>
                  <Link href={`/messages/${c.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-sand/60">
                    <div className="relative">
                      <Avatar src={c.other.avatar} name={c.other.name} size={48} />
                      {c.property && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.property.photo.replace("w=1600", "w=200")} alt="" className="absolute -bottom-1 -right-1 h-6 w-6 rounded-[6px] border-2 border-white object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={cn("truncate", c.awaitingReply ? "font-semibold" : "font-medium")}>{c.other.name}</p>
                        {c.other.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-cubbon" />}
                        <Badge tone={c.kind === "property" ? "sky" : "terra"} className="shrink-0">
                          {c.kind === "property" ? <><Home className="h-3 w-3" /> Owner</> : <><Users className="h-3 w-3" /> Flatmate</>}
                        </Badge>
                      </div>
                      {c.property && <p className="truncate text-xs text-muted">{c.property.title}</p>}
                      <p className={cn("truncate text-sm", c.awaitingReply ? "text-ink" : "text-muted")}>{c.last ? `${c.last.mine ? "You: " : ""}${c.last.body}` : "No messages yet — say hi"}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="text-xs text-muted">{c.last ? relativeDays(c.last.at) : ""}</span>
                      {c.awaitingReply && <span className="h-2.5 w-2.5 rounded-full bg-terra" aria-label="Awaiting your reply" />}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
