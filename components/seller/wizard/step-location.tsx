"use client";

import { Crosshair } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { saveStepAction } from "@/app/actions/seller";
import { Field, Input, Select } from "@/components/ui/primitives";
import type { Locality, Property } from "@/lib/types";
import { distanceKm } from "@/lib/utils";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

const PinMap = dynamic(() => import("@/components/seller/pin-map"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-sand" /> });

const ZONES: Locality["zone"][] = ["Central", "East", "ORR", "South", "West", "North"];

export function StepLocation({ property, localities }: { property: Property; localities: Locality[] }) {
  const [localityId, setLocalityId] = useState(property.locality_id);
  const [pos, setPos] = useState({ lat: property.lat, lng: property.lng });
  const [address, setAddress] = useState(property.address);
  const { pending, error, saved, run, setError } = useStepSave(property.id, 2);
  const loc = localities.find((l) => l.id === localityId)!;
  const off = distanceKm(pos, loc);

  return (
    <StepCard title="Where is it?" subtitle="Pick the locality, then drag the pin to your building's gate.">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Locality">
          <Select
            value={localityId}
            onChange={(e) => {
              const l = localities.find((x) => x.id === e.target.value)!;
              setLocalityId(l.id);
              setPos({ lat: l.lat, lng: l.lng });
            }}
          >
            {ZONES.map((z) => (
              <optgroup key={z} label={z === "ORR" ? "ORR & South-East" : `${z} Bangalore`}>
                {localities.filter((l) => l.zone === z).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
        </Field>
        <Field label="Street address" hint="Building / street. Your flat number stays private.">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={`e.g. 12th Cross, ${loc.name}`} />
        </Field>
      </div>
      <div className="relative mt-5 h-[380px] overflow-hidden rounded-[16px] border border-line">
        <PinMap lat={pos.lat} lng={pos.lng} onChange={setPos} />
        <button type="button" onClick={() => setPos({ lat: loc.lat, lng: loc.lng })} className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium shadow">
          <Crosshair className="h-3.5 w-3.5" /> Reset to {loc.name}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted num">
        Pin: {pos.lat.toFixed(5)}, {pos.lng.toFixed(5)} · {off < 0.05 ? "at locality centre — drag it to your gate" : `${off.toFixed(1)} km from ${loc.name} centre`}
        {loc.metro_station && ` · nearest metro: ${loc.metro_station} (${loc.metro_line} line)`}
      </p>
      <WizardNav
        id={property.id}
        step={2}
        pending={pending}
        error={error}
        saved={saved}
        onSave={(advance) => {
          if (off > 6) return setError(`That pin is ${off.toFixed(1)} km from ${loc.name}. Pick the right locality or move the pin.`);
          run(() => saveStepAction(property.id, { locality_id: localityId, lat: pos.lat, lng: pos.lng, address: address.trim() || `${loc.name}, Bengaluru`, wizard_step: Math.max(property.wizard_step, advance ? 3 : 2) }), advance);
        }}
      />
    </StepCard>
  );
}
