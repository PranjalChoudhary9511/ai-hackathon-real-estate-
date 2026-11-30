"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/primitives";
import type { FormState, ProfilePatch } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

export function ConciergeChat({ form, onPatch, aiEnabled }: { form: FormState; onPatch: (p: ProfilePatch) => void; aiEnabled: boolean }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [chips, setChips] = useState<string[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [offline, setOffline] = useState(!aiEnabled);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  }, [form]);
  const scroller = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  async function send(text: string | null) {
    const next = text ? [...messages, { role: "user" as const, content: text }] : messages;
    if (text) setMessages(next);
    setInput("");
    setChips([]);
    setBusy(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next, profile: formRef.current, asked: offline ? asked : undefined }) });
      const data = (await res.json()) as { reply?: string; patch?: ProfilePatch; chips?: string[]; asked?: string[]; offline?: boolean; error?: string };
      if (data.patch && Object.keys(data.patch).length) onPatch(data.patch);
      if (data.offline) {
        setOffline(true);
        setAsked(data.asked ?? asked);
        setChips(data.chips ?? []);
      }
      setMessages((m) => [...m, { role: "assistant", content: data.reply ?? data.error ?? "Sorry, something went wrong." }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "I couldn't reach the server — your form still saves normally." }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void send(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  return (
    <div className="flex h-full min-h-[560px] flex-col overflow-hidden rounded-[20px] border border-line bg-night text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-terra">
          <Sparkles className="h-4.5 w-4.5" />
        </span>
        <div className="flex-1">
          <p className="font-semibold">Every Space concierge</p>
          <p className="text-xs text-white/60">Chat instead of filling forms — I&apos;ll fill it in for you.</p>
        </div>
        {offline ? <Badge tone="glass" className="!bg-white/10 !text-white/80">offline mode</Badge> : <Badge tone="glass" className="!bg-terra/20 !text-white">Claude</Badge>}
      </div>
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-[16px] px-4 py-2.5 text-[15px] leading-relaxed", m.role === "user" ? "rounded-br-[4px] bg-white text-ink" : "rounded-bl-[4px] bg-white/10 text-white")}>{m.content}</p>
            </motion.div>
          ))}
        </AnimatePresence>
        {busy && (
          <div className="flex gap-1 px-2 py-2" aria-label="Concierge is typing">
            {[0, 1, 2].map((d) => (
              <motion.span key={d} className="h-2 w-2 rounded-full bg-white/50" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }} />
            ))}
          </div>
        )}
      </div>
      {chips.length > 0 && !busy && (
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {chips.map((c) => (
            <button key={c} onClick={() => send(c)} className="rounded-full border border-white/20 px-3 py-1.5 text-[13px] text-white/90 transition hover:bg-white/10">
              {c}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim() && !busy) void send(input.trim());
        }}
        className="flex items-center gap-2 border-t border-white/10 p-3"
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your answer…" className="h-11 flex-1 rounded-full bg-white/10 px-4 text-[15px] text-white placeholder:text-white/40 outline-none focus:bg-white/15" />
        <button disabled={busy || !input.trim()} className="grid h-11 w-11 place-items-center rounded-full bg-terra transition hover:bg-terra-600 disabled:opacity-40" aria-label="Send">
          <ArrowUp className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
