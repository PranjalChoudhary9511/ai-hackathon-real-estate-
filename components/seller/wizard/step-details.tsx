"use client";

import { Info, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { saveStepAction } from "@/app/actions/seller";
import { Chip, Field, Input, Select, Switch, Textarea } from "@/components/ui/primitives";
import type { Locality, Property } from "@/lib/types";
import { CATEGORY_LABEL, cn, formatINR } from "@/lib/utils";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

const HIGHLIGHTS_HOME = ["Cauvery water", "Full power backup", "Lake view", "East facing", "Pet friendly", "Gated society", "Metro walkable", "Bachelors welcome", "Newly painted", "Modular kitchen", "Quiet street", "Kids' play area", "Covered parking", "Vastu compliant"];
const HIGHLIGHTS_WORK = ["Plug-and-play", "24×7 access", "Metro walkable", "Dedicated parking", "Redundant fibre", "Phone booths", "Rooftop café", "Grade-A building"];

type Form = Pick<Property, "price" | "deposit_months" | "maintenance" | "area_sqft" | "bhk" | "bathrooms" | "balconies" | "floor" | "total_floors" | "furnishing" | "facing" | "age_years" | "available_from" | "tenant_pref" | "seats" | "rera_id" | "khata" | "title" | "description" | "highlights" | "is_new_project">;

export function StepDetails({ property, locality }: { property: Property; locality: Locality }) {
  const commercial = ["office", "coworking", "retail"].includes(property.category);
  const shared = ["pg", "coliving"].includes(property.category);
  const sale = property.intent === "sale";
  const [f, setF] = useState<Form>({
    price: property.price, deposit_months: property.deposit_months, maintenance: property.maintenance, area_sqft: property.area_sqft, bhk: property.bhk,
    bathrooms: property.bathrooms, balconies: property.balconies, floor: property.floor, total_floors: property.total_floors, furnishing: property.furnishing,
    facing: property.facing, age_years: property.age_years, available_from: property.available_from, tenant_pref: property.tenant_pref, seats: property.seats,
    rera_id: property.rera_id, khata: property.khata, title: property.title, description: property.description, highlights: property.highlights, is_new_project: property.is_new_project,
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const num = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => set(k, (e.target.value === "" ? 0 : Number(e.target.value)) as never);
  const { pending, error, saved, run, setError } = useStepSave(property.id, 3);

  // Fair-price benchmark from locality averages
  const bench = useMemo(() => {
    if (property.category === "coworking") return Math.round(9000 * (locality.avg_price_sqft / 12000));
    if (sale) return Math.round((f.area_sqft || 1000) * locality.avg_price_sqft);
    if (commercial) return Math.round((f.area_sqft || 1000) * 95 * (locality.avg_price_sqft / 12000));
    if (shared) return Math.round(14000 * (locality.avg_rent_2bhk / 34000));
    return Math.round(locality.avg_rent_2bhk * (0.55 + (f.bhk || 1) * 0.24));
  }, [f.area_sqft, f.bhk, locality, sale, commercial, shared, property.category]);
  const ratio = f.price > 0 ? f.price / bench : 0;
  const verdict = !f.price ? null : ratio < 0.85 ? ["Great value", "text-cubbon", "bg-cubbon"] : ratio <= 1.12 ? ["Fair price", "text-cubbon", "bg-cubbon"] : ratio <= 1.3 ? ["Above market", "text-[#9a6a00]", "bg-marigold"] : ["Well above market", "text-danger", "bg-danger"];

  const writeDescription = () => {
    const kind = commercial ? CATEGORY_LABEL[property.category]!.toLowerCase() + " space" : shared ? CATEGORY_LABEL[property.category] + " room" : `${f.bhk} BHK ${CATEGORY_LABEL[property.category]!.toLowerCase()}`;
    const furn = f.furnishing === "furnished" ? "fully furnished" : f.furnishing === "semi" ? "semi-furnished" : "unfurnished";
    const hl = f.highlights.length ? ` Highlights: ${f.highlights.join(", ").toLowerCase()}.` : "";
    set(
      "description",
      `A ${furn}, ${f.facing.toLowerCase()}-facing ${kind} of ${f.area_sqft.toLocaleString("en-IN")} sq ft in ${locality.name}, on floor ${f.floor} of ${f.total_floors}.${hl} ${locality.blurb} Available from ${new Date(f.available_from).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. Water, power, rules and costs are listed below — ask me anything in chat.`,
    );
  };

  const priceLabel = property.category === "coworking" ? "Price per seat / month (₹)" : sale ? "Asking price (₹)" : "Rent / month (₹)";

  return (
    <StepCard title="Details & pricing" subtitle="The basics buyers filter on first.">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={priceLabel}>
          <Input type="number" min={0} value={f.price || ""} onChange={num("price")} placeholder="0" className="num" />
        </Field>
        <div className="rounded-[12px] border border-line bg-sand/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Fair-price meter</p>
          <p className="mt-1 text-sm">
            {locality.name} benchmark: <strong className="num">{sale ? formatINR(bench, { compact: true }) : formatINR(bench)}</strong>
          </p>
          <div className="relative mt-3 h-2 rounded-full bg-gradient-to-r from-cubbon via-marigold to-danger">
            {f.price > 0 && <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-ink shadow" style={{ left: `${Math.min(100, Math.max(0, ((ratio - 0.7) / 0.8) * 100))}%` }} />}
          </div>
          {verdict && <p className={cn("mt-2 text-sm font-semibold", verdict[1])}>{verdict[0]} · {Math.round(ratio * 100)}% of benchmark</p>}
        </div>
        {!sale && (
          <Field label="Security deposit (months)" hint={f.deposit_months > 3 ? "Karnataka's Rent Act caps deposits at 3 months — higher deposits get fewer requests." : "≤ 3 months earns a ‘Fair deposit’ badge."}>
            <Input type="number" min={0} max={12} value={f.deposit_months} onChange={num("deposit_months")} className={cn("num", f.deposit_months > 3 && "border-marigold")} />
          </Field>
        )}
        {!sale && (
          <Field label="Maintenance / month (₹)">
            <Input type="number" min={0} value={f.maintenance || ""} onChange={num("maintenance")} className="num" />
          </Field>
        )}
        <Field label={shared ? "Room size (sq ft)" : "Carpet / super area (sq ft)"}>
          <Input type="number" min={0} value={f.area_sqft || ""} onChange={num("area_sqft")} className="num" />
        </Field>
        {property.category === "coworking" || property.category === "office" ? (
          <Field label="Seats">
            <Input type="number" min={0} value={f.seats ?? ""} onChange={(e) => set("seats", e.target.value ? Number(e.target.value) : null)} className="num" />
          </Field>
        ) : !commercial ? (
          <Field label="Bedrooms (BHK)">
            <Select value={f.bhk} onChange={(e) => set("bhk", Number(e.target.value))}>
              {[0, 1, 2, 3, 4, 5].map((b) => (
                <option key={b} value={b}>
                  {b === 0 ? "Studio / 1RK" : `${b} BHK`}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Field label="Bathrooms">
          <Input type="number" min={0} value={f.bathrooms} onChange={num("bathrooms")} className="num" />
        </Field>
        {!commercial && (
          <Field label="Balconies">
            <Input type="number" min={0} value={f.balconies} onChange={num("balconies")} className="num" />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Floor">
            <Input type="number" min={0} value={f.floor} onChange={num("floor")} className="num" />
          </Field>
          <Field label="Total floors">
            <Input type="number" min={1} value={f.total_floors} onChange={num("total_floors")} className="num" />
          </Field>
        </div>
        <Field label="Furnishing">
          <Select value={f.furnishing} onChange={(e) => set("furnishing", e.target.value as Form["furnishing"])}>
            <option value="furnished">Fully furnished</option>
            <option value="semi">Semi-furnished</option>
            <option value="unfurnished">Unfurnished</option>
          </Select>
        </Field>
        <Field label="Facing">
          <Select value={f.facing} onChange={(e) => set("facing", e.target.value)}>
            {["East", "North", "North-East", "North-West", "West", "South", "South-East", "South-West"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
        </Field>
        <Field label="Age of building (years)">
          <Input type="number" min={0} value={f.age_years} onChange={num("age_years")} className="num" />
        </Field>
        <Field label="Available from">
          <Input type="date" value={f.available_from} onChange={(e) => set("available_from", e.target.value)} />
        </Field>
        {!sale && (
          <Field label="Preferred tenants">
            <Select value={f.tenant_pref} onChange={(e) => set("tenant_pref", e.target.value as Form["tenant_pref"])}>
              <option value="any">Anyone</option>
              <option value="family">Families</option>
              <option value="bachelors">Bachelors</option>
              <option value="women">Women only</option>
              <option value="men">Men only</option>
              <option value="company">Company lease</option>
            </Select>
          </Field>
        )}
        {sale && (
          <>
            <Field label="K-RERA registration ID" hint="Shown prominently — buyers trust RERA-registered listings.">
              <Input value={f.rera_id ?? ""} onChange={(e) => set("rera_id", e.target.value || null)} placeholder="PRM/KA/RERA/1251/…" />
            </Field>
            <Field label="Khata">
              <Select value={f.khata ?? ""} onChange={(e) => set("khata", (e.target.value || null) as Form["khata"])}>
                <option value="">Not sure</option>
                <option value="A">A Khata</option>
                <option value="e-khata">e-Khata</option>
                <option value="B">B Khata</option>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Switch checked={f.is_new_project} onChange={(v) => set("is_new_project", v)} label="New launch / under construction (shows dated construction updates)" />
            </div>
          </>
        )}
      </div>

      <div className="mt-8">
        <p className="mb-3 text-sm font-semibold text-ink-2">Highlights (pick up to 4)</p>
        <div className="flex flex-wrap gap-2">
          {(commercial ? HIGHLIGHTS_WORK : HIGHLIGHTS_HOME).map((h) => (
            <Chip key={h} active={f.highlights.includes(h)} onClick={() => setF((x) => ({ ...x, highlights: x.highlights.includes(h) ? x.highlights.filter((y) => y !== h) : [...x.highlights, h].slice(-4) }))}>
              {h}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-5">
        <Field label="Listing title" hint="Leave blank and we'll write one like ‘2 BHK apartment in HSR Layout’.">
          <Input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Auto-generated if empty" />
        </Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-ink-2">Description</span>
            <button type="button" onClick={writeDescription} className="inline-flex items-center gap-1 text-xs font-semibold text-terra hover:underline">
              <Wand2 className="h-3.5 w-3.5" /> Write it for me
            </button>
          </div>
          <Textarea rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="What makes it a great place to live or work? What's not included?" />
          <p className="mt-1 flex items-center gap-1 text-xs text-muted">
            <Info className="h-3.5 w-3.5" /> Please don’t add phone numbers — chat keeps your number private until you choose to share it.
          </p>
        </div>
      </div>

      <WizardNav
        id={property.id}
        step={3}
        pending={pending}
        error={error}
        saved={saved}
        onSave={(advance) => {
          if (advance && f.price <= 0) return setError("Add a price to continue.");
          if (advance && f.area_sqft <= 0) return setError("Add the area in sq ft.");
          if (/(\+91|\b[6-9]\d{9}\b)/.test(f.description)) return setError("Remove the phone number from the description.");
          run(() => saveStepAction(property.id, { ...f, wizard_step: Math.max(property.wizard_step, advance ? 4 : 3) }), advance);
        }}
      />
    </StepCard>
  );
}
