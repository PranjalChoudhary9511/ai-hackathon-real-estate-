"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowUp, BadgeCheck, CalendarDays, Phone, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { getThreadAction, sendMessageAction, shareContactAction } from "@/app/actions/messages";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Badge } from "@/components/ui/primitives";
import type { Thread } from "@/lib/data/messages";
import { cn } from "@/lib/utils";

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function ThreadView({ initial, meId }: { initial: Thread; meId: string }) {
  const [thread, setThread] = useState(initial);
  const [text, setText] = useState("");
  const [sending, startSend] = useTransition();
  const [, startShare] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const convId = initial.conversation.id;

  // Poll for new messages every 3 s
  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden) return;
      const t = await getThreadAction(convId);
      if (t) setThread(t);
    }, 3000);
    return () => clearInterval(id);
  }, [convId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [thread.messages.length]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setText("");
    const optimistic = { id: `tmp-${Date.now()}`, conversation_id: convId, sender_id: meId, body, created_at: new Date().toISOString() };
    setThread((t) => ({ ...t, messages: [...t.messages, optimistic] }));
    startSend(async () => {
      const r = await sendMessageAction(convId, body);
      if ("error" in r && r.error) toast.error(r.error);
      const t = await getThreadAction(convId);
      if (t) setThread(t);
    });
  }

  function share() {
    startShare(async () => {
      const r = await shareContactAction(convId);
      if ("error" in r && r.error) {
        toast.error(r.error);
        return;
      }
      const t = await getThreadAction(convId);
      if (t) setThread(t);
      toast.success(t?.contact.revealed ? "Numbers exchanged" : "Shared — they'll see it once they share too");
    });
  }

  const { other, property, contact } = thread;

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[560px] flex-col overflow-hidden rounded-[20px] border border-line bg-white">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-line px-4 py-3 md:px-5">
        <Link href="/messages" className="rounded-full p-1.5 hover:bg-sand" aria-label="Back to inbox">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <Avatar src={other.avatar} name={other.name} size={40} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate font-semibold">
            {other.name} {other.verified && <BadgeCheck className="h-4 w-4 text-cubbon" />}
          </p>
          <p className="text-xs text-muted">{other.is_owner ? `Verified owner${other.response_rate ? ` · replies to ${other.response_rate}% of messages` : ""}` : "Flatmate match"}</p>
        </div>
        {contact.revealed ? (
          <Badge tone="green" className="hidden sm:inline-flex">
            <Phone className="h-3.5 w-3.5" /> {contact.revealed.phone ?? contact.revealed.email}
          </Badge>
        ) : (
          <Button size="sm" variant={contact.iShared ? "ghost" : "outline"} onClick={share} disabled={contact.iShared}>
            <Phone className="h-4 w-4" /> {contact.iShared ? "Waiting for them" : "Share my number"}
          </Button>
        )}
      </div>

      {/* property context */}
      {property && (
        <div className="flex items-center gap-3 border-b border-line bg-sand/50 px-4 py-3 md:px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={property.photo.replace("w=1600", "w=300")} alt="" className="h-12 w-16 rounded-[8px] object-cover" />
          <div className="min-w-0 flex-1">
            <Link href={`/property/${property.slug}`} className="line-clamp-1 text-sm font-semibold hover:underline">{property.title}</Link>
            <p className="text-xs text-muted">{property.locality} · {property.price}</p>
          </div>
          <ButtonLink href={`/property/${property.slug}#visit`} size="sm" variant="primary">
            <CalendarDays className="h-4 w-4" /> Book a visit
          </ButtonLink>
        </div>
      )}

      {/* messages */}
      <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto px-4 py-5 md:px-6">
        <div className="mx-auto mb-4 flex max-w-md items-start gap-2 rounded-[12px] bg-marigold-50 px-3.5 py-2.5 text-xs text-[#7a5300]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Never pay a token amount or deposit before you&apos;ve visited. Every Space never asks for money over chat.</span>
        </div>
        {contact.revealed && (
          <p className="mx-auto max-w-md rounded-[12px] bg-cubbon-50 px-3.5 py-2.5 text-center text-xs text-cubbon">
            You both shared contact details · {other.name.split(" ")[0]}: {[contact.revealed.phone, contact.revealed.email].filter(Boolean).join(" · ")}
          </p>
        )}
        {contact.theyShared && !contact.iShared && <p className="mx-auto max-w-md text-center text-xs text-muted">{other.name.split(" ")[0]} has shared their number — share yours to exchange.</p>}
        <AnimatePresence initial={false}>
          {thread.messages.map((m, i) => {
            const d = day(m.created_at);
            const prev = thread.messages[i - 1];
            const showDay = !prev || day(prev.created_at) !== d;
            const mine = m.sender_id === meId;
            return (
              <div key={m.id}>
                {showDay && <p className="py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-muted">{d}</p>}
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[78%] rounded-[18px] px-4 py-2.5", mine ? "rounded-br-[4px] bg-ink text-white" : "rounded-bl-[4px] bg-sand text-ink")}>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.body}</p>
                    <p className={cn("mt-1 text-right text-[10px]", mine ? "text-white/50" : "text-muted")}>{time(m.created_at)}</p>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-end gap-2 border-t border-line p-3"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={`Message ${other.name.split(" ")[0]}…`}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-[22px] border border-line bg-white px-4 py-2.5 text-[15px] outline-none focus:border-ink"
        />
        <button disabled={sending || !text.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-2 disabled:opacity-40" aria-label="Send">
          <ArrowUp className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
