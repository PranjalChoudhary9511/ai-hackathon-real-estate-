import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { WizardShell } from "@/components/seller/wizard/shell";
import { StepIntent } from "@/components/seller/wizard/step-intent";
import { StepLocation } from "@/components/seller/wizard/step-location";
import { StepDetails } from "@/components/seller/wizard/step-details";
import { StepMetrics } from "@/components/seller/wizard/step-metrics";
import { StepMedia } from "@/components/seller/wizard/step-media";
import { StepSlots } from "@/components/seller/wizard/step-slots";
import { StepSubmit } from "@/components/seller/wizard/step-submit";
import { LOCALITIES } from "@/data/localities";
import { requireUser } from "@/lib/auth";
import { completeness, getEditable, localityDefaults, wizardData } from "@/lib/data/seller";
import { metricsFor } from "@/lib/metrics/definitions";

export const metadata: Metadata = { title: "Listing wizard" };

export default async function WizardPage({ params }: { params: Promise<{ id: string; step: string }> }) {
  const { id, step: stepRaw } = await params;
  const user = await requireUser(`/sell/new/${id}/1`);
  const property = await getEditable(user, id);
  if (!property) notFound();
  const step = Number(stepRaw);
  if (!Number.isInteger(step) || step < 1 || step > 7) redirect(`/sell/new/${id}/1`);

  const data = await wizardData(id);
  const comp = completeness(property, { ...data, planRooms: data.plan?.rooms.length ?? 0 });
  const locality = LOCALITIES.find((l) => l.id === property.locality_id)!;

  return (
    <WizardShell property={property} step={step} score={comp.score}>
      {step === 1 && <StepIntent property={property} />}
      {step === 2 && <StepLocation property={property} localities={LOCALITIES} />}
      {step === 3 && <StepDetails property={property} locality={locality} />}
      {step === 4 && (
        <StepMetrics
          property={property}
          defs={metricsFor(property.category)}
          values={Object.fromEntries(data.metrics.map((m) => [m.key, m.value]))}
          defaults={localityDefaults(property)}
          locality={locality.name}
        />
      )}
      {step === 5 && <StepMedia property={property} media={data.media} scenes={data.scenes} plan={data.plan} missingRooms={comp.missingRooms} />}
      {step === 6 && <StepSlots property={property} slots={data.slots} />}
      {step === 7 && <StepSubmit property={property} checks={comp.checks} score={comp.score} locality={locality.name} counts={{ photos: data.media.filter((m) => m.kind === "photo").length, scenes: data.scenes.length, metrics: comp.filled, metricsTotal: comp.total, slots: data.slots.length }} />}
    </WizardShell>
  );
}
