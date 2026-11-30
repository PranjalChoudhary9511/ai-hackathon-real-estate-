"use client";

import { AlertTriangle, BadgeCheck, Briefcase, Cigarette, Heart, Languages, Mail, MapPin, MessageCircle, Moon, Phone, PawPrint, Sparkles, Sun, Utensils, Wine, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { startFlatmateChatAction } from "@/app/actions/flatmates";
import { Button } from "@/components/ui/button";
import { Badge, Modal, Ring } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import type { MatchResult } from "@/lib/matching/score";
import type { LifestyleProfile } from "@/lib/types";
import { formatINR } from "@/lib/utils";

export interface DetailPerson {
  id: string;
  name: string;
  avatar: string | null;
  verified: boolean;
  profile: LifestyleProfile;
  match: MatchResult | null;
  contact: { phone: string | null; email: string | null } | null;
}

const SLEEP: Record<string, string> = { early: "Early bird", flexible: "Flexible sleeper", late: "Night owl" };
const DIET: Record<string, string> = { veg: "Vegetarian", eggetarian: "Eggetarian", nonveg: "Non-veg", jain: "Jain", vegan: "Vegan" };
const OCC: Record<string, string> = { student: "Student", working: "Working professional", freelancer: "Freelancer", founder: "Founder" };
const WORK: Record<string, string> = { office: "Works from office", hybrid: "Hybrid work", remote: "Works from home" };
const GUESTS: Record<string, string> = { rarely: "Rarely hosts guests", sometimes: "Occasional guests", often: "Often has guests" };
const COOK: Record<string, string> = { never: "Doesn't cook", sometimes: "Cooks sometimes", daily: "Cooks daily" };
const SMOKE: Record<string, string> = { no: "Non-smoker", outside: "Smokes outside only", yes: "Smoker" };
const DRINK: Record<string, string> = { no: "Doesn't drink", social: "Social drinker", regular: "Drinks regularly" };
const PETS: Record<string, string> = { have: "Has a pet", love: "Pet lover", ok: "Fine with pets", no: "No pets please" };
const FIT: Record<string, string> = { daily: "Works out daily", sometimes: "Works out sometimes", never: "Not a gym person" };

/** Everything we know about someone you swiped right on. Contact opens for demo personas and mutual likes. */
export function PersonDetail({ person, open, onClose, matched }: { person: DetailPerson | null; open: boolean; onClose: () => void; matched?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [, setTick] = useState(0);
  if (!person) return <Modal open={false} onClose={onClose}>{null}</Modal>;
  const { profile: p, match } = person;
  const t = p.traits;
  const first = person.name.split(" ")[0];
  const locs = p.preferred_localities.map((s) => LOCALITIES.find((l) => l.slug === s)?.name).filter(Boolean);

  const facts: { icon: typeof Sun; label: string }[] = [
    { icon: t.sleep === "late" ? Moon : Sun, label: SLEEP[t.sleep ?? ""] ?? "" },
    { icon: Utensils, label: DIET[t.diet ?? ""] ?? "" },
    { icon: Sparkles, label: t.cleanliness ? `Tidiness ${t.cleanliness}/5` : "" },
    { icon: Briefcase, label: WORK[t.work_mode ?? ""] ?? "" },
    { icon: Utensils, label: COOK[t.cooking ?? ""] ?? "" },
    { icon: Heart, label: GUESTS[t.guests ?? ""] ?? "" },
    { icon: Cigarette, label: SMOKE[t.smoking ?? ""] ?? "" },
    { icon: Wine, label: DRINK[t.drinking ?? ""] ?? "" },
    { icon: PawPrint, label: PETS[t.pets ?? ""] ?? "" },
    { icon: Sparkles, label: FIT[t.fitness ?? ""] ?? "" },
    { icon: Languages, label: (t.languages ?? []).join(", ") },
  ].filter((f) => f.label);

  function chat() {
    start(async () => {
      const r = await startFlatmateChatAction(person!.id);
      if (r.conversationId) router.push(`/messages/${r.conversationId}`);
      else toast.error(r.error ?? "Couldn't open chat.");
    });
  }

  return (
    <Modal open={open} onClose={onClose} className="sm:max-w-xl" title={`${first}'s full profile`}>
      <div>
        <div className="relative h-72 bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {person.avatar && <img src={person.avatar} alt={person.name} className="h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
          {match && (
            <div className="absolute right-4 top-4 rounded-full bg-white/95 p-1">
              <Ring value={match.score} size={60} stroke={5} />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="flex items-center gap-2 text-3xl font-semibold">
              {person.name}
              {t.age ? `, ${t.age}` : ""}
              {person.verified && <BadgeCheck className="h-6 w-6" aria-label="Verified" />}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
              <Briefcase className="h-4 w-4" /> {OCC[t.occupation ?? ""] ?? "—"}
              {t.company_or_college ? ` · ${t.company_or_college}` : ""}
            </p>
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {matched && (
            <div className="rounded-[12px] bg-cubbon-50 px-4 py-3 text-sm font-medium text-cubbon">
              🎉 It&apos;s a match — you and {first} liked each other{match ? ` (${match.score}% compatible)` : ""}.
            </div>
          )}

          {p.bio && <p className="text-[15px] leading-relaxed text-ink-2">“{p.bio}”</p>}

          {match && (match.reasons.length > 0 || match.conflicts.length > 0) && (
            <div>
              <p className="eyebrow mb-2">Why you match · {match.score}%</p>
              <div className="flex flex-wrap gap-1.5">
                {match.reasons.map((r) => (
                  <Badge key={r} tone="green">{r}</Badge>
                ))}
                {match.conflicts.map((r) => (
                  <Badge key={r} tone="amber"><AlertTriangle className="h-3 w-3" /> {r}</Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="eyebrow mb-2">Lifestyle</p>
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              {facts.map((f) => (
                <span key={f.label} className="flex items-center gap-2 rounded-[10px] bg-sand px-3 py-2 text-ink-2">
                  <f.icon className="h-4 w-4 shrink-0 text-terra" /> {f.label}
                </span>
              ))}
            </div>
          </div>

          {(t.hobbies?.length ?? 0) > 0 && (
            <div>
              <p className="eyebrow mb-2">Into</p>
              <div className="flex flex-wrap gap-1.5">
                {t.hobbies!.map((h) => <Badge key={h}>{h}</Badge>)}
              </div>
            </div>
          )}

          <div>
            <p className="eyebrow mb-2">Looking for</p>
            <ul className="space-y-1.5 text-sm text-ink-2">
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-terra" /> {locs.join(", ") || "Anywhere in Bangalore"}</li>
              <li className="flex items-start gap-2"><span className="num mt-0.5 w-4 shrink-0 text-center font-semibold text-terra">₹</span> {formatINR(p.budget_min, { compact: true })}–{formatINR(p.budget_max, { compact: true })} per month{t.room_type ? ` · ${t.room_type === "either" ? "private or shared room" : `${t.room_type} room`}` : ""}</li>
              {p.move_in_date && <li className="flex items-start gap-2"><span className="mt-0.5 w-4 shrink-0 text-center">📅</span> Moving in from {new Date(p.move_in_date).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</li>}
              {t.commute_to && <li className="flex items-start gap-2"><Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-terra" /> Commutes to {t.commute_to.label}</li>}
            </ul>
          </div>

          <div className="rounded-[14px] border border-line p-4">
            <p className="eyebrow mb-2">Contact</p>
            {person.contact ? (
              <ul className="space-y-1.5 text-sm">
                {person.contact.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-terra" /> <a href={`tel:${person.contact.phone.replace(/\s/g, "")}`} className="font-medium hover:underline">{person.contact.phone}</a></li>}
                {person.contact.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-terra" /> <a href={`mailto:${person.contact.email}`} className="font-medium hover:underline">{person.contact.email}</a></li>}
                <li className="pt-1 text-xs text-muted">Shared because you liked {first}. Please be respectful — Every Space never shares numbers without a like.</li>
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted"><Lock className="h-4 w-4" /> {first}&apos;s phone and email unlock when they like you back.</p>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {person.contact && (
              <Button variant="accent" size="lg" className="flex-1" disabled={pending} onClick={chat}>
                <MessageCircle className="h-5 w-5" /> {pending ? "Opening…" : `Message ${first}`}
              </Button>
            )}
            <Button variant="outline" size="lg" className="flex-1" onClick={() => { setTick((x) => x + 1); onClose(); }}>Keep swiping</Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
