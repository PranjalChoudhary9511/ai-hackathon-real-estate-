"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera, Check, Cloud, Loader2, Search as SearchIcon, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { saveProfileAction, uploadProfilePhotoAction } from "@/app/actions/profile";
import { ButtonLink, Button } from "@/components/ui/button";
import { Input, Ring, Select, Switch, Textarea } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import { applyPatch, completeness, FESTIVALS, HOBBIES, LANGUAGES, OPT, type FormState, type ProfilePatch } from "@/lib/profile/schema";
import { cn, formatINR } from "@/lib/utils";
import { ConciergeChat } from "./concierge-chat";
import { FieldShell, LocalityPicker, MultiChips, Scale, SingleChips, YesNo } from "./fields";

const STEPS = ["About you", "Work & schedule", "Food & kitchen", "Habits", "Home vibe", "Budget & places", "Dealbreakers", "Photos & bio"];

/** Which step each concierge-fillable key lives on (so we can jump there when it's filled). */
const KEY_STEP: Record<string, number> = {
  gender: 0, age: 0, languages: 0, festivals: 0, prayer_space: 0, fitness: 0,
  occupation: 1, company_or_college: 1, commute_locality: 1, work_mode: 1, wfh_needs_quiet: 1, sleep: 1,
  diet: 2, cooking: 2, veg_kitchen: 2,
  smoking: 3, drinking: 3, guests: 3, pets: 3,
  cleanliness: 4, noise: 4, social: 4, hobbies: 4, room_type: 4, furnishing: 4,
  budget_min: 5, budget_max: 5, preferred_localities: 5, move_in_date: 5, looking_for_flatmate: 5,
  flatmate_gender: 6, no_smokers: 6, no_pets: 6, no_drinking: 6, women_only: 6,
  bio: 7,
};

export function ProfileBuilder({ initial, avatar, firstName, aiEnabled }: { initial: FormState; avatar: string | null; firstName: string; aiEnabled: boolean }) {
  const [form, setForm] = useState<FormState>(initial);
  const [step, setStep] = useState(0);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [mobilePane, setMobilePane] = useState<"form" | "chat">("form");
  const [, startUpload] = useTransition();
  const [uploading, setUploading] = useState(false);
  const firstRender = useRef(true);
  const pct = completeness(form);

  // Autosave (debounced)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setStatus("saving");
    const t = setTimeout(async () => {
      const r = await saveProfileAction(form);
      setStatus(r && "error" in r && r.error ? "error" : "saved");
    }, 700);
    return () => clearTimeout(t);
  }, [form]);

  const t = form.traits;
  const setT = (k: string, v: unknown) => setForm((f) => ({ ...f, traits: { ...f.traits, [k]: v } }));
  const setD = (k: string, v: unknown) => setForm((f) => ({ ...f, dealbreakers: { ...f.dealbreakers, [k]: v } }));
  const fl = (k: string) => flash.has(k);

  const onPatch = useCallback((patch: ProfilePatch) => {
    setForm((f) => {
      const { state, changed } = applyPatch(f, patch);
      if (changed.length) {
        setFlash(new Set(changed));
        const target = Math.max(...changed.map((k) => KEY_STEP[k] ?? -1));
        if (target >= 0) setStep(target);
        setTimeout(() => setFlash(new Set()), 1800);
      }
      return state;
    });
  }, []);

  const steps: React.ReactNode[] = [
    // 0 · About you
    <>
      <FieldShell label="I identify as" flash={fl("gender")} hint="Optional — only used for flatmate preferences.">
        <SingleChips options={OPT.gender} value={t.gender} onChange={(v) => setT("gender", v)} />
      </FieldShell>
      <FieldShell label="Age" flash={fl("age")}>
        <Input type="number" min={16} max={90} className="max-w-32" value={t.age ?? ""} onChange={(e) => setT("age", e.target.value ? Number(e.target.value) : undefined)} />
      </FieldShell>
      <FieldShell label="Languages I speak" flash={fl("languages")}>
        <MultiChips options={LANGUAGES} value={t.languages} onChange={(v) => setT("languages", v)} />
      </FieldShell>
      <FieldShell label="Hometown" hint="Fun context for flatmates.">
        <Input className="max-w-sm" placeholder="e.g. Mysuru, Kochi, Pune" value={(t.hometown as string) ?? ""} onChange={(e) => setT("hometown", e.target.value)} />
      </FieldShell>
      <FieldShell label="Festivals I celebrate at home (optional)" flash={fl("festivals")}>
        <MultiChips options={FESTIVALS} value={t.festivals} onChange={(v) => setT("festivals", v)} />
      </FieldShell>
      <FieldShell label="I'd like a small prayer / meditation space" flash={fl("prayer_space")}>
        <YesNo value={t.prayer_space} onChange={(v) => setT("prayer_space", v)} />
      </FieldShell>
      <FieldShell label="Workouts" flash={fl("fitness")}>
        <SingleChips options={OPT.fitness} value={t.fitness} onChange={(v) => setT("fitness", v)} />
      </FieldShell>
    </>,
    // 1 · Work & schedule
    <>
      <FieldShell label="I am a" flash={fl("occupation")}>
        <SingleChips options={OPT.occupation} value={t.occupation} onChange={(v) => setT("occupation", v)} />
      </FieldShell>
      <FieldShell label="Company / college" flash={fl("company_or_college")}>
        <Input className="max-w-sm" placeholder="e.g. Flipkart, IISc" value={t.company_or_college ?? ""} onChange={(e) => setT("company_or_college", e.target.value)} />
      </FieldShell>
      <FieldShell label="Office / campus is in" flash={fl("commute_locality")} hint="We use it to show commute times on every listing.">
        <Select className="max-w-sm" value={form.commute_locality ?? ""} onChange={(e) => setForm((f) => ({ ...f, commute_locality: e.target.value || null }))}>
          <option value="">Choose a locality</option>
          {LOCALITIES.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.name}
            </option>
          ))}
        </Select>
      </FieldShell>
      <FieldShell label="Work mode" flash={fl("work_mode")}>
        <SingleChips options={OPT.work_mode} value={t.work_mode} onChange={(v) => setT("work_mode", v)} />
      </FieldShell>
      <FieldShell label="Shift" >
        <SingleChips options={[["day", "Day"], ["night", "Night shift"], ["rotational", "Rotational"]] as const} value={t.shift as "day" | undefined} onChange={(v) => setT("shift", v)} />
      </FieldShell>
      <FieldShell label="I need quiet hours for calls" flash={fl("wfh_needs_quiet")}>
        <YesNo value={t.wfh_needs_quiet} onChange={(v) => setT("wfh_needs_quiet", v)} />
      </FieldShell>
      <FieldShell label="Sleep schedule" flash={fl("sleep")}>
        <SingleChips options={OPT.sleep} value={t.sleep} onChange={(v) => setT("sleep", v)} />
      </FieldShell>
    </>,
    // 2 · Food & kitchen
    <>
      <FieldShell label="Diet" flash={fl("diet")}>
        <SingleChips options={OPT.diet} value={t.diet} onChange={(v) => setT("diet", v)} />
      </FieldShell>
      <FieldShell label="I cook" flash={fl("cooking")}>
        <SingleChips options={OPT.cooking} value={t.cooking} onChange={(v) => setT("cooking", v)} />
      </FieldShell>
      <FieldShell label="I need a veg-only kitchen" flash={fl("veg_kitchen")}>
        <YesNo value={form.dealbreakers.veg_kitchen} onChange={(v) => setD("veg_kitchen", v)} />
      </FieldShell>
      <FieldShell label="Spice tolerance">
        <Scale value={t.spice as number | undefined} onChange={(v) => setT("spice", v)} left="Mild" right="Andhra-level" />
      </FieldShell>
      <FieldShell label="Cuisines I cook / love">
        <MultiChips options={["South Indian", "North Indian", "Bengali", "Chinese", "Continental", "Baking", "Healthy / salads"]} value={t.cuisines as string[] | undefined} onChange={(v) => setT("cuisines", v)} />
      </FieldShell>
      <FieldShell label="Happy to share groceries & meals">
        <YesNo value={t.share_meals as boolean | undefined} onChange={(v) => setT("share_meals", v)} />
      </FieldShell>
    </>,
    // 3 · Habits
    <>
      <FieldShell label="Smoking" flash={fl("smoking")}>
        <SingleChips options={OPT.smoking} value={t.smoking} onChange={(v) => setT("smoking", v)} />
      </FieldShell>
      <FieldShell label="Drinking" flash={fl("drinking")}>
        <SingleChips options={OPT.drinking} value={t.drinking} onChange={(v) => setT("drinking", v)} />
      </FieldShell>
      <FieldShell label="Friends over" flash={fl("guests")}>
        <SingleChips options={OPT.guests} value={t.guests} onChange={(v) => setT("guests", v)} />
      </FieldShell>
      <FieldShell label="Overnight guests are okay">
        <YesNo value={t.overnight_guests as boolean | undefined} onChange={(v) => setT("overnight_guests", v)} />
      </FieldShell>
      <FieldShell label="Pets" flash={fl("pets")}>
        <SingleChips options={OPT.pets} value={t.pets} onChange={(v) => setT("pets", v)} />
      </FieldShell>
      <FieldShell label="Music">
        <SingleChips options={[["headphones", "Headphones only"], ["speakers", "Speakers are fine"], ["any", "Don't mind"]] as const} value={t.music as "any" | undefined} onChange={(v) => setT("music", v)} />
      </FieldShell>
    </>,
    // 4 · Home vibe
    <>
      <FieldShell label="Tidiness" flash={fl("cleanliness")}>
        <Scale value={t.cleanliness} onChange={(v) => setT("cleanliness", v)} left="Relaxed" right="Spotless" />
      </FieldShell>
      <FieldShell label="Noise tolerance" flash={fl("noise")}>
        <Scale value={t.noise} onChange={(v) => setT("noise", v)} left="Library quiet" right="Bring the noise" />
      </FieldShell>
      <FieldShell label="Social energy at home" flash={fl("social")}>
        <Scale value={t.social} onChange={(v) => setT("social", v)} left="Introvert" right="Extrovert" />
      </FieldShell>
      <FieldShell label="Chores" >
        <SingleChips options={[["rotate", "Rotate chores"], ["help", "Hire house help"], ["own", "Each to their own"]] as const} value={t.chores as "own" | undefined} onChange={(v) => setT("chores", v)} />
      </FieldShell>
      <FieldShell label="AC at night">
        <SingleChips options={[["always", "Always"], ["summer", "Summers only"], ["never", "Fan is enough"]] as const} value={t.ac as "never" | undefined} onChange={(v) => setT("ac", v)} />
      </FieldShell>
      <FieldShell label="Things I love" flash={fl("hobbies")}>
        <MultiChips options={HOBBIES} value={t.hobbies} onChange={(v) => setT("hobbies", v)} max={8} />
      </FieldShell>
      <FieldShell label="Room" flash={fl("room_type")}>
        <SingleChips options={OPT.room_type} value={t.room_type} onChange={(v) => setT("room_type", v)} />
      </FieldShell>
      <FieldShell label="Furnishing" flash={fl("furnishing")}>
        <SingleChips options={OPT.furnishing} value={t.furnishing} onChange={(v) => setT("furnishing", v)} />
      </FieldShell>
    </>,
    // 5 · Budget & places
    <>
      <FieldShell label={`My share of rent: ${formatINR(form.budget_min)} – ${formatINR(form.budget_max)} / month`} flash={fl("budget_min") || fl("budget_max")}>
        <div className="grid max-w-md grid-cols-2 gap-3">
          <label className="text-xs text-muted">
            Min
            <input type="range" min={5000} max={100000} step={1000} value={form.budget_min} onChange={(e) => setForm((f) => ({ ...f, budget_min: Number(e.target.value), budget_max: Math.max(f.budget_max, Number(e.target.value)) }))} className="mt-1 w-full accent-[#0e0e10]" />
          </label>
          <label className="text-xs text-muted">
            Max
            <input type="range" min={5000} max={150000} step={1000} value={form.budget_max} onChange={(e) => setForm((f) => ({ ...f, budget_max: Math.max(f.budget_min, Number(e.target.value)) }))} className="mt-1 w-full accent-[#0e0e10]" />
          </label>
        </div>
      </FieldShell>
      <FieldShell label="Localities I'm considering" flash={fl("preferred_localities")}>
        <LocalityPicker value={form.preferred_localities} onChange={(v) => setForm((f) => ({ ...f, preferred_localities: v }))} />
      </FieldShell>
      <FieldShell label="Move-in date" flash={fl("move_in_date")}>
        <Input type="date" className="max-w-xs" value={form.move_in_date ?? ""} onChange={(e) => setForm((f) => ({ ...f, move_in_date: e.target.value || null }))} />
      </FieldShell>
      <FieldShell label="Show me in flatmate matching" flash={fl("looking_for_flatmate")}>
        <Switch checked={form.looking_for_flatmate} onChange={(v) => setForm((f) => ({ ...f, looking_for_flatmate: v }))} label={form.looking_for_flatmate ? "Visible to compatible people" : "Hidden"} />
      </FieldShell>
    </>,
    // 6 · Dealbreakers
    <>
      <p className="mb-2 rounded-[12px] bg-sand px-4 py-3 text-sm text-ink-2">Dealbreakers filter people out completely. Everything else just changes the match score. We never filter by caste or religion.</p>
      <FieldShell label="I'd live with" flash={fl("flatmate_gender")}>
        <SingleChips options={OPT.flatmate_gender} value={form.dealbreakers.flatmate_gender as "any" | undefined} onChange={(v) => setD("flatmate_gender", v ?? "any")} />
      </FieldShell>
      {t.gender === "woman" && (
        <FieldShell label="Women-only mode" flash={fl("women_only")} hint="Only women see you, and you only see women.">
          <Switch checked={form.women_only} onChange={(v) => setForm((f) => ({ ...f, women_only: v }))} label={form.women_only ? "On" : "Off"} />
        </FieldShell>
      )}
      <FieldShell label="No smokers" flash={fl("no_smokers")}>
        <YesNo value={form.dealbreakers.no_smokers} onChange={(v) => setD("no_smokers", v)} yes="Dealbreaker" no="Fine" />
      </FieldShell>
      <FieldShell label="No pets" flash={fl("no_pets")}>
        <YesNo value={form.dealbreakers.no_pets} onChange={(v) => setD("no_pets", v)} yes="Dealbreaker" no="Fine" />
      </FieldShell>
      <FieldShell label="No regular drinking at home" flash={fl("no_drinking")}>
        <YesNo value={form.dealbreakers.no_drinking} onChange={(v) => setD("no_drinking", v)} yes="Dealbreaker" no="Fine" />
      </FieldShell>
      <FieldShell label="Veg-only kitchen" flash={fl("veg_kitchen")}>
        <YesNo value={form.dealbreakers.veg_kitchen} onChange={(v) => setD("veg_kitchen", v)} yes="Dealbreaker" no="Fine" />
      </FieldShell>
    </>,
    // 7 · Photos & bio
    <>
      <FieldShell label="Photos" hint="Your first photo is your card cover.">
        <div className="flex flex-wrap gap-3">
          {(form.photos.length ? form.photos : avatar ? [avatar] : []).map((p, i) => (
            <div key={p + i} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-28 w-24 rounded-[12px] object-cover" />
              {form.photos.length > 0 && (
                <button type="button" onClick={() => setForm((f) => ({ ...f, photos: f.photos.filter((_, j) => j !== i) }))} className="absolute -right-2 -top-2 rounded-full bg-white px-1.5 text-xs shadow">
                  ✕
                </button>
              )}
            </div>
          ))}
          <label className={cn("grid h-28 w-24 cursor-pointer place-items-center rounded-[12px] border border-dashed border-line text-xs text-muted hover:border-ink/40", uploading && "opacity-60")}>
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <span className="flex flex-col items-center gap-1"><Camera className="h-5 w-5" /> Add</span>}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const fd = new FormData();
                fd.set("file", file);
                setUploading(true);
                startUpload(async () => {
                  const r = await uploadProfilePhotoAction(fd);
                  setUploading(false);
                  if (r.url) setForm((f) => ({ ...f, photos: [...(f.photos.length ? f.photos : avatar ? [avatar] : []), r.url!].slice(0, 6) }));
                });
              }}
            />
          </label>
        </div>
      </FieldShell>
      <FieldShell label="About me" flash={fl("bio")} hint={`${form.bio.length}/400`}>
        <Textarea maxLength={400} value={form.bio} placeholder="A line or two for potential flatmates…" onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} />
      </FieldShell>
    </>,
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      {/* mobile pane switch */}
      <div className="flex gap-2 lg:hidden">
        <Button size="sm" variant={mobilePane === "form" ? "primary" : "outline"} onClick={() => setMobilePane("form")}>Profile form</Button>
        <Button size="sm" variant={mobilePane === "chat" ? "primary" : "outline"} onClick={() => setMobilePane("chat")}>Chat with concierge</Button>
      </div>

      <section className={cn("rounded-[20px] border border-line bg-white", mobilePane === "chat" && "hidden lg:block")}>
        <div className="flex items-center gap-4 border-b border-line p-5">
          <Ring value={pct} size={60} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{pct >= 80 ? "Looking great — you're match-ready" : `Complete your profile, ${firstName}`}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted">
              {status === "saving" ? <><Loader2 className="h-3 w-3 animate-spin" /> Saving…</> : status === "saved" ? <><Cloud className="h-3 w-3" /> All changes saved</> : status === "error" ? "Couldn't save — check your connection" : "Changes save automatically"}
            </p>
          </div>
        </div>
        <div className="flex gap-1.5 overflow-x-auto border-b border-line px-5 py-3 no-scrollbar">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => setStep(i)} className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition", i === step ? "bg-ink text-white" : "text-muted hover:bg-sand hover:text-ink")}>
              {i + 1}. {s}
            </button>
          ))}
        </div>
        <div className="min-h-[460px] p-5 md:p-7">
          <p className="eyebrow">Step {step + 1} of {STEPS.length}</p>
          <h2 className="display mb-4 mt-1 text-3xl">{STEPS[step]}</h2>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }} className="space-y-1">
              {steps[step]}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between border-t border-line p-5">
          <Button variant="ghost" size="sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button size="sm" onClick={() => setStep((s) => s + 1)}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <div className="flex gap-2">
              <ButtonLink href="/search?mode=rent" size="sm" variant="outline">
                <SearchIcon className="h-4 w-4" /> Search homes
              </ButtonLink>
              <ButtonLink href="/flatmates" size="sm" variant="accent">
                <Users className="h-4 w-4" /> Find flatmates
              </ButtonLink>
            </div>
          )}
        </div>
        {pct >= 80 && step < STEPS.length - 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-[20px] bg-cubbon-50 px-5 py-3 text-sm text-cubbon">
            <span className="flex items-center gap-2 font-medium"><Check className="h-4 w-4" /> Your profile is {pct}% complete.</span>
            <ButtonLink href="/flatmates" size="sm" variant="success">Start matching</ButtonLink>
          </div>
        )}
      </section>

      <section className={cn("lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]", mobilePane === "form" && "hidden lg:block")}>
        <ConciergeChat form={form} onPatch={onPatch} aiEnabled={aiEnabled} />
      </section>
    </div>
  );
}
