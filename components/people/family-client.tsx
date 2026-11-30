"use client";

import { Accessibility, Baby, Dumbbell, HeartPulse, Pencil, PawPrint, Plus, Trash2, VolumeX, Leaf, BriefcaseBusiness } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteFamilyMemberAction, saveFamilyMemberAction, type MemberInput } from "@/app/actions/family";
import { Button } from "@/components/ui/button";
import { Chip, Field, Input, Modal, Select } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import type { FamilyMember } from "@/lib/types";
import { cn } from "@/lib/utils";

const COLORS = ["#c2562f", "#2e6b52", "#3b6fd8", "#e8a317", "#8b5cf6", "#0e0e10"];
const RELATIONS = ["Spouse", "Partner", "Mother", "Father", "Son", "Daughter", "Sibling", "Grandparent", "Friend"];

const NEED_TOGGLES: { k: keyof MemberInput; label: string; icon: typeof Baby }[] = [
  { k: "accessibility", label: "Lift / ground floor", icon: Accessibility },
  { k: "schools_nearby", label: "School nearby", icon: Baby },
  { k: "hospital_nearby", label: "Hospital nearby", icon: HeartPulse },
  { k: "veg_kitchen", label: "Veg kitchen", icon: Leaf },
  { k: "pets", label: "Has a pet", icon: PawPrint },
  { k: "quiet", label: "Needs quiet", icon: VolumeX },
  { k: "gym", label: "Gym in society", icon: Dumbbell },
];

function toInput(m?: FamilyMember): MemberInput {
  const slug = m?.needs.commute_to ? LOCALITIES.find((l) => Math.abs(l.lat - m.needs.commute_to!.lat) < 0.0005 && Math.abs(l.lng - m.needs.commute_to!.lng) < 0.0005)?.slug ?? null : null;
  return {
    id: m?.id,
    name: m?.name ?? "",
    relation: m?.relation ?? "Spouse",
    age: m?.age ?? null,
    avatar_color: m?.avatar_color ?? COLORS[0]!,
    commute_label: m?.needs.commute_to?.label.split(" · ")[0] ?? "",
    commute_locality: slug,
    min_bedrooms: Number(m?.needs.min_bedrooms ?? 0),
    accessibility: !!m?.needs.accessibility,
    schools_nearby: !!m?.needs.schools_nearby,
    hospital_nearby: !!m?.needs.hospital_nearby,
    veg_kitchen: !!m?.needs.veg_kitchen,
    pets: !!m?.needs.pets,
    quiet: !!m?.needs.quiet,
    gym: !!m?.needs.gym,
    budget_share: Number(m?.needs.budget_share ?? 0),
  };
}

export function FamilyMembers({ members }: { members: FamilyMember[] }) {
  const [editing, setEditing] = useState<MemberInput | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  function save() {
    if (!editing) return;
    start(async () => {
      const r = await saveFamilyMemberAction(editing);
      if ("error" in r && r.error) return void toast.error(r.error);
      toast.success(editing.id ? "Member updated" : `${editing.name} added to your family`);
      setEditing(null);
      router.refresh();
    });
  }
  function remove(id: string, name: string) {
    start(async () => {
      await deleteFamilyMemberAction(id);
      toast(`${name} removed`);
      router.refresh();
    });
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div key={m.id} className="rounded-[16px] border border-line bg-white p-5">
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-lg font-semibold text-white" style={{ background: m.avatar_color }}>
                {m.name[0]?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{m.name}</p>
                <p className="text-sm text-muted">{m.relation}{m.age ? ` · ${m.age}` : ""}</p>
              </div>
              <button onClick={() => setEditing(toInput(m))} className="rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink" aria-label={`Edit ${m.name}`}>
                <Pencil className="h-4 w-4" />
              </button>
              <button disabled={pending} onClick={() => remove(m.id, m.name)} className="rounded-full p-1.5 text-muted hover:bg-danger-50 hover:text-danger" aria-label={`Remove ${m.name}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {m.needs.commute_to && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky">
                  <BriefcaseBusiness className="h-3 w-3" /> {m.needs.commute_to.label}
                </span>
              )}
              {NEED_TOGGLES.filter((n) => m.needs[n.k as string]).map((n) => (
                <span key={n.k} className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink-2">
                  <n.icon className="h-3 w-3" /> {n.label}
                </span>
              ))}
              {Number(m.needs.min_bedrooms) > 0 && <span className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink-2">{String(m.needs.min_bedrooms)}+ bedrooms</span>}
            </div>
          </div>
        ))}
        <button onClick={() => setEditing(toInput())} className="grid min-h-40 place-items-center rounded-[16px] border-2 border-dashed border-line bg-white/60 p-5 text-center transition hover:border-terra hover:bg-terra-50/40">
          <span>
            <span className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-terra text-white">
              <Plus className="h-6 w-6" />
            </span>
            <span className="font-semibold">Add member</span>
            <span className="mt-1 block text-xs text-muted">Partner, parents, kids, roommates…</span>
          </span>
        </button>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.name}` : "Add a family member"} className="sm:max-w-xl">
        {editing && (
          <div className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <Input value={editing.name} autoFocus onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Diya" />
              </Field>
              <Field label="Age">
                <Input type="number" min={0} max={110} value={editing.age ?? ""} onChange={(e) => setEditing({ ...editing, age: e.target.value ? Number(e.target.value) : null })} />
              </Field>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink-2">Relation</p>
              <div className="flex flex-wrap gap-2">
                {RELATIONS.map((r) => (
                  <Chip key={r} active={editing.relation === r} onClick={() => setEditing({ ...editing, relation: r })}>{r}</Chip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink-2">Colour</p>
              <div className="flex gap-2">
                {COLORS.map((c) => (
                  <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => setEditing({ ...editing, avatar_color: c })} className={cn("h-8 w-8 rounded-full ring-offset-2 transition", editing.avatar_color === c && "ring-2 ring-ink")} style={{ background: c }} />
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Daily commute to" hint="Office, college or school">
                <Input value={editing.commute_label ?? ""} onChange={(e) => setEditing({ ...editing, commute_label: e.target.value })} placeholder="e.g. Office, NPS school" />
              </Field>
              <Field label="In locality">
                <Select value={editing.commute_locality ?? ""} onChange={(e) => setEditing({ ...editing, commute_locality: e.target.value || null })}>
                  <option value="">No daily commute</option>
                  {LOCALITIES.map((l) => (
                    <option key={l.slug} value={l.slug}>{l.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink-2">Needs</p>
              <div className="flex flex-wrap gap-2">
                {NEED_TOGGLES.map((n) => (
                  <Chip key={n.k} active={!!editing[n.k]} onClick={() => setEditing({ ...editing, [n.k]: !editing[n.k] })}>
                    <n.icon className="h-3.5 w-3.5" /> {n.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Needs at least (bedrooms)">
                <Select value={String(editing.min_bedrooms ?? 0)} onChange={(e) => setEditing({ ...editing, min_bedrooms: Number(e.target.value) })}>
                  <option value="0">No preference</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}
                </Select>
              </Field>
              <Field label="Contributes to rent (₹/month)">
                <Input type="number" min={0} step={1000} value={editing.budget_share ?? 0} onChange={(e) => setEditing({ ...editing, budget_share: Number(e.target.value) || 0 })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={save} disabled={pending || !editing.name.trim()}>{pending ? "Saving…" : editing.id ? "Save changes" : "Add member"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
