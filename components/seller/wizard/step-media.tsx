"use client";

import { ArrowDown, ArrowUp, BadgeCheck, Camera, CheckCircle2, CircleAlert, ImagePlus, Loader2, Rotate3d, ScanSearch, Sparkles, Star, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addPhotoUrlAction,
  deleteSceneAction,
  mediaActionAction,
  sampleTourAction,
  saveFloorPlanAction,
  saveStepAction,
  uploadMediaAction,
  uploadPanoAction,
} from "@/app/actions/seller";
import { Button } from "@/components/ui/button";
import { Badge, Input, Select } from "@/components/ui/primitives";
import { FLOORPLAN_TEMPLATES, templateFor } from "@/lib/floorplans";
import { PHOTOS, unsplash } from "@/lib/seed/media";
import type { FloorPlan, Property, PropertyMedia, TourScene } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

export function StepMedia({ property, media, scenes, plan, missingRooms }: { property: Property; media: PropertyMedia[]; scenes: TourScene[]; plan: FloorPlan | null; missingRooms: string[] }) {
  const { pending, error, saved, run } = useStepSave(property.id, 5);
  return (
    <div className="space-y-6">
      <Photos property={property} media={media.filter((m) => m.kind === "photo")} missingRooms={missingRooms} />
      <Tour property={property} scenes={scenes} />
      <Plan property={property} plan={plan} />
      <WizardNav id={property.id} step={5} pending={pending} error={error} saved={saved} onSave={(advance) => run(() => saveStepAction(property.id, { wizard_step: Math.max(property.wizard_step, advance ? 6 : 5) }), advance)} />
    </div>
  );
}

function useMutate() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const go = (fn: () => Promise<{ error?: string } | undefined>, ok?: string) =>
    start(async () => {
      const r = await fn();
      if (r?.error) toast.error(r.error);
      else {
        if (ok) toast.success(ok);
        router.refresh();
      }
    });
  return { busy, go };
}

/* ───────────── Photos ───────────── */
function Photos({ property, media, missingRooms }: { property: Property; media: PropertyMedia[]; missingRooms: string[] }) {
  const { busy, go } = useMutate();
  const router = useRouter();
  const [tagging, setTagging] = useState(false);
  const [missing, setMissing] = useState<string[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const commercial = ["office", "coworking", "retail"].includes(property.category);

  const tag = async (ids?: string[]) => {
    setTagging(true);
    try {
      const res = await fetch("/api/ai/tag-photos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ propertyId: property.id, mediaIds: ids }) });
      const j = (await res.json()) as { error?: string; missing?: string[]; ai?: boolean; results?: unknown[] };
      if (!res.ok) throw new Error(j.error ?? "Tagging failed");
      setMissing(j.missing ?? []);
      toast.success(`${j.ai ? "Claude" : "Auto-tagger"} tagged ${j.results?.length ?? 0} photo(s)`);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setTagging(false);
    }
  };

  const upload = (files: FileList | null) => {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    go(async () => {
      const r = await uploadMediaAction(property.id, fd);
      if (!r.error && r.ids?.length) void tag(r.ids);
      return r;
    }, `${files.length} photo(s) uploaded`);
  };

  const samples = commercial ? PHOTOS.office.slice(0, 5) : [PHOTOS.living[0]!, PHOTOS.kitchen[0]!, PHOTOS.bedroom[0]!, PHOTOS.bathroom[0]!, PHOTOS.living[3]!];
  const addSamples = () =>
    go(async () => {
      const ids: string[] = [];
      for (const s of samples) {
        const r = await addPhotoUrlAction(property.id, unsplash(s));
        if (r.error) return r;
        ids.push(...(r.ids ?? []));
      }
      void tag(ids);
      return {};
    }, "Sample photos added");

  const miss = missing ?? missingRooms.map((r) => `No ${r} photo yet`);

  return (
    <StepCard title="Photos" subtitle="Upload real, recent photos. Our AI tags each room and flags anything a buyer would find off-putting.">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
        className="flex flex-col items-center justify-center gap-3 rounded-[16px] border-2 border-dashed border-line bg-sand/50 px-6 py-10 text-center"
      >
        <ImagePlus className="h-8 w-8 text-muted" />
        <p className="font-medium">Drag photos here, or</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => fileRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Choose photos
          </Button>
          <Button variant="outline" onClick={addSamples} disabled={busy}>
            <Sparkles className="h-4 w-4" /> Add sample photos (demo)
          </Button>
        </div>
        <p className="text-xs text-muted">JPG, PNG or WebP · up to 20 MB each · capture date is recorded</p>
        <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {miss.length ? (
          miss.map((m) => (
            <Badge key={m} tone="amber">
              <CircleAlert className="h-3.5 w-3.5" /> {m}
            </Badge>
          ))
        ) : media.length ? (
          <Badge tone="green">
            <CheckCircle2 className="h-3.5 w-3.5" /> All key rooms covered
          </Badge>
        ) : null}
        {media.length > 0 && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => tag()} disabled={tagging}>
            {tagging ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />} Re-run AI tagging
          </Button>
        )}
      </div>

      {media.length > 0 && (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {media.map((m, i) => {
            const isCover = property.cover_url === m.url || (!property.cover_url && i === 0);
            const q = m.quality?.score;
            return (
              <li key={m.id} className="overflow-hidden rounded-[14px] border border-line bg-white">
                <div className="relative aspect-[4/3] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url.replace("w=1600", "w=700")} alt={m.room ?? "Listing photo"} className="h-full w-full object-cover" />
                  <div className="absolute left-2 top-2 flex flex-wrap gap-1">
                    {isCover && <Badge tone="ink">Cover</Badge>}
                    {m.is_representative && <Badge tone="amber">Representative</Badge>}
                  </div>
                  {tagging && !m.ai_tags && <div className="absolute inset-0 grid place-items-center bg-white/60"><Loader2 className="h-6 w-6 animate-spin" /></div>}
                </div>
                <div className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{m.ai_tags?.room ?? m.room ?? "Untagged"}</span>
                    {q !== undefined && <span className={cn("text-xs font-semibold num", q >= 80 ? "text-cubbon" : q >= 60 ? "text-[#9a6a00]" : "text-danger")}>Quality {q}</span>}
                  </div>
                  {m.ai_tags && (
                    <p className="mt-0.5 text-[11px] text-muted">
                      {(m.ai_tags as { source?: string }).source === "heuristic" ? "Auto-tagged" : "Tagged by Claude"}
                      {m.ai_tags.confidence !== undefined && ` · ${Math.round(m.ai_tags.confidence * 100)}% sure`}
                      {m.ai_tags.features?.length ? ` · ${m.ai_tags.features.slice(0, 3).join(", ")}` : ""}
                    </p>
                  )}
                  {m.quality?.issues?.length ? <p className="mt-1 text-xs text-danger">⚠ {m.quality.issues.join(" · ")}</p> : null}
                  <div className="mt-3 flex items-center gap-1">
                    <IconBtn label="Make cover" onClick={() => go(() => mediaActionAction(property.id, m.id, "cover"))} active={isCover}>
                      <Star className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Move up" onClick={() => go(() => mediaActionAction(property.id, m.id, "up"))}>
                      <ArrowUp className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Move down" onClick={() => go(() => mediaActionAction(property.id, m.id, "down"))}>
                      <ArrowDown className="h-4 w-4" />
                    </IconBtn>
                    <button type="button" onClick={() => go(() => mediaActionAction(property.id, m.id, "representative"))} className={cn("ml-1 rounded-full px-2.5 py-1 text-[11px] font-medium", m.is_representative ? "bg-marigold-50 text-[#9a6a00]" : "text-muted hover:bg-sand")}>
                      {m.is_representative ? "Representative" : "Real photo"}
                    </button>
                    <IconBtn label="Delete photo" onClick={() => go(() => mediaActionAction(property.id, m.id, "delete"), "Photo removed")} className="ml-auto hover:text-danger">
                      <Trash2 className="h-4 w-4" />
                    </IconBtn>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </StepCard>
  );
}

function IconBtn({ children, label, onClick, active, className }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean; className?: string }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cn("grid h-8 w-8 place-items-center rounded-full text-ink-2 hover:bg-sand", active && "bg-ink text-white hover:bg-ink", className)}>
      {children}
    </button>
  );
}

/* ───────────── 360 tour ───────────── */
function Tour({ property, scenes }: { property: Property; scenes: TourScene[] }) {
  const { busy, go } = useMutate();
  const [room, setRoom] = useState("");
  const [template, setTemplate] = useState(templateFor(property.category, property.bhk));
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadPano = (f: File | undefined) => {
    if (!f) return;
    const img = new Image();
    const url = URL.createObjectURL(f);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = img.width / img.height;
      if (Math.abs(ratio - 2) > 0.1) toast.warning(`That photo is ${ratio.toFixed(2)}:1 — 360° photo-spheres are 2:1. It may look stretched.`);
      const fd = new FormData();
      fd.set("file", f);
      fd.set("room", room);
      go(() => uploadPanoAction(property.id, fd), "360° scene added");
      setRoom("");
    };
    img.src = url;
  };

  return (
    <StepCard title="360° tour" subtitle="Use your phone's panorama / photo-sphere mode in the centre of each room. Scenes are linked automatically so buyers can walk room to room.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room name, e.g. Master bedroom" className="sm:max-w-xs" />
        <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
          <Camera className="h-4 w-4" /> Upload 360° photo
        </Button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => uploadPano(e.target.files?.[0])} />
      </div>
      <div className="mt-4 flex flex-col gap-3 rounded-[14px] bg-sand/70 p-4 sm:flex-row sm:items-center">
        <Rotate3d className="h-5 w-5 shrink-0 text-terra" />
        <p className="flex-1 text-sm text-ink-2">No 360° camera yet? Start with a sample tour for your layout (clearly marked as representative until you replace rooms).</p>
        <Select value={template} onChange={(e) => setTemplate(e.target.value)} className="h-9 sm:w-40">
          {Object.entries(FLOORPLAN_TEMPLATES).map(([k, t]) => (
            <option key={k} value={k}>
              {t.label}
            </option>
          ))}
        </Select>
        <Button size="sm" onClick={() => go(() => sampleTourAction(property.id, template), "Sample tour + floor plan created")} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Use sample 360° tour
        </Button>
      </div>
      {scenes.length > 0 ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {scenes.map((s) => (
            <li key={s.id} className="group relative overflow-hidden rounded-[12px] border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.thumb_url} alt={s.room} className="aspect-[2/1] w-full object-cover" />
              <div className="flex items-center justify-between px-2.5 py-2">
                <span className="truncate text-xs font-semibold">{s.room}</span>
                <span className="text-[10px] text-muted">{s.links.length} links</span>
              </div>
              <button type="button" onClick={() => go(() => deleteSceneAction(property.id, s.id))} aria-label={`Delete ${s.room}`} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 opacity-0 transition group-hover:opacity-100">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm text-muted">No scenes yet. Listings with a 360° tour get about 3× more visit requests.</p>
      )}
    </StepCard>
  );
}

/* ───────────── Floor plan ───────────── */
function Plan({ property, plan }: { property: Property; plan: FloorPlan | null }) {
  const { busy, go } = useMutate();
  const initialTpl = templateFor(property.category, property.bhk);
  const [template, setTemplate] = useState(initialTpl);
  const tpl = FLOORPLAN_TEMPLATES[template]!;
  const [names, setNames] = useState<Record<string, string>>(() => Object.fromEntries((plan?.rooms ?? []).map((r) => [r.id, r.name])));
  const nameOf = (id: string, d: string) => names[id] ?? d;

  return (
    <StepCard title="Floor plan" subtitle="Pick the closest layout and rename rooms. Buyers click a room to jump into its 360° view.">
      <div className="grid gap-6 md:grid-cols-[1fr_260px]">
        <div className="rounded-[14px] border border-line bg-sand/40 p-3">
          <svg viewBox={`-1 -1 102 ${tpl.height + 2}`} className="w-full">
            {tpl.rooms.map((r) => (
              <g key={r.id}>
                <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={r.kind === "balcony" ? "#e8f2ed" : r.kind === "bathroom" ? "#eaf0fc" : r.kind === "kitchen" ? "#fbede6" : "#ffffff"} stroke="#0e0e10" strokeWidth={0.6} />
                <text x={r.x + r.w / 2} y={r.y + r.h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={r.w < 16 ? 2.2 : 3} fill="#3a3a40" fontFamily="var(--font-figtree)">
                  {nameOf(r.id, r.name)}
                </text>
              </g>
            ))}
          </svg>
          {plan && <p className="mt-2 flex items-center gap-1 text-xs text-cubbon"><BadgeCheck className="h-3.5 w-3.5" /> Saved plan with {plan.rooms.filter((r) => r.scene_id).length}/{plan.rooms.length} rooms linked to 360° scenes</p>}
        </div>
        <div className="space-y-3">
          <Select value={template} onChange={(e) => setTemplate(e.target.value)}>
            {Object.entries(FLOORPLAN_TEMPLATES).map(([k, t]) => (
              <option key={k} value={k}>
                {t.label}
              </option>
            ))}
          </Select>
          <div className="max-h-72 space-y-2 overflow-auto pr-1">
            {tpl.rooms.map((r) => (
              <Input key={r.id} value={nameOf(r.id, r.name)} onChange={(e) => setNames((n) => ({ ...n, [r.id]: e.target.value }))} className="h-9 text-sm" />
            ))}
          </div>
          <Button className="w-full" variant="outline" disabled={busy} onClick={() => go(() => saveFloorPlanAction(property.id, template, Object.fromEntries(tpl.rooms.map((r) => [r.id, nameOf(r.id, r.name)]))), "Floor plan saved")}>
            Save floor plan
          </Button>
        </div>
      </div>
    </StepCard>
  );
}
