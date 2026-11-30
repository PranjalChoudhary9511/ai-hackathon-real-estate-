"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock, FileUp, FlaskConical, KeyRound, Landmark, Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { submitKycAction, type KycResult } from "@/app/actions/kyc";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Field, Input, Select } from "@/components/ui/primitives";
import { isValidAadhaar, PAN_RE, SANDBOX_AADHAAR, SANDBOX_OTP } from "@/lib/kyc/verhoeff";
import { cn } from "@/lib/utils";

const STEPS = ["Consent", "Aadhaar", "Ownership", "Done"];

export function KycFlow({ defaultName }: { defaultName: string }) {
  const [step, setStep] = useState(0);
  const [consent, setConsent] = useState(false);
  const [name, setName] = useState(defaultName);
  const [aadhaar, setAadhaar] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [pan, setPan] = useState("");
  const [docType, setDocType] = useState("e-Khata");
  const [docOwner, setDocOwner] = useState(defaultName);
  const [doc, setDoc] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<KycResult | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const digits = aadhaar.replace(/\D/g, "").slice(0, 12);
  const pretty = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  const aadhaarOk = useMemo(() => isValidAadhaar(digits), [digits]);
  const panOk = !pan || PAN_RE.test(pan.toUpperCase());

  const submit = () => {
    setError(null);
    const fd = new FormData();
    fd.set("consent", String(consent));
    fd.set("name", name);
    fd.set("aadhaar", digits);
    fd.set("otp", otp);
    fd.set("pan", pan.toUpperCase());
    fd.set("doc_type", docType);
    fd.set("doc_owner", docOwner);
    if (doc) fd.set("doc", doc);
    start(async () => {
      const r = await submitKycAction(fd);
      if (r.error) setError(r.error);
      else {
        setResult(r);
        setStep(3);
        router.refresh();
      }
    });
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-white">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-marigold-50 px-6 py-3 text-sm text-[#7a5300]">
        <span className="flex items-center gap-2 font-semibold">
          <FlaskConical className="h-4 w-4" /> SANDBOX — no real Aadhaar/DigiLocker call is made
        </span>
        <span className="hidden sm:inline">Test Aadhaar {SANDBOX_AADHAAR.replace(/(\d{4})(?=\d)/g, "$1 ")} · OTP {SANDBOX_OTP}</span>
      </div>

      <ol className="flex border-b border-line">
        {STEPS.map((s, i) => (
          <li key={s} className={cn("flex-1 border-b-2 px-3 py-3 text-center text-[13px] font-semibold", i === step ? "border-ink text-ink" : i < step ? "border-cubbon text-cubbon" : "border-transparent text-muted")}>
            {i < step ? "✓ " : `${i + 1}. `}
            {s}
          </li>
        ))}
      </ol>

      <div className="p-6 md:p-8">
        {error && <p className="mb-5 rounded-[10px] bg-danger-50 px-4 py-3 text-sm text-danger">{error}</p>}
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
            {step === 0 && (
              <div>
                <div className="rounded-[16px] border border-line p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-sky-50 text-sky">
                      <Landmark className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="font-semibold">DigiLocker (sandbox)</p>
                      <p className="text-sm text-muted">Every Space is requesting access to:</p>
                    </div>
                  </div>
                  <ul className="mt-5 space-y-2 text-[15px] text-ink-2">
                    <li>• Your name as on Aadhaar</li>
                    <li>• The last 4 digits of your Aadhaar (never the full number)</li>
                    <li>• A one-time OTP check on your Aadhaar-linked mobile</li>
                  </ul>
                  <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-[10px] bg-sand p-4 text-sm">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#0e0e10]" />
                    I consent to Every Space verifying my identity for listing a property. I understand I can withdraw consent and request deletion at any time.
                  </label>
                </div>
                <p className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <Lock className="h-3.5 w-3.5" /> Encrypted in transit. Full Aadhaar numbers are never stored or logged.
                </p>
                <div className="mt-6 flex justify-end">
                  <Button disabled={!consent} onClick={() => setStep(1)}>
                    Allow & continue <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <Field label="Full name (as on Aadhaar)">
                  <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </Field>
                <Field label="Aadhaar number" hint={digits.length === 12 ? (aadhaarOk ? "Checksum OK" : "This number fails the Verhoeff checksum.") : `Sandbox test number: ${SANDBOX_AADHAAR.replace(/(\d{4})(?=\d)/g, "$1 ")}`}>
                  <div className="relative">
                    <Input value={pretty} onChange={(e) => { setAadhaar(e.target.value); setOtpSent(false); }} inputMode="numeric" placeholder="XXXX XXXX XXXX" autoComplete="off" className={cn("pr-28 font-mono tracking-wider", digits.length === 12 && (aadhaarOk ? "border-cubbon" : "border-danger"))} />
                    <button type="button" onClick={() => setAadhaar(SANDBOX_AADHAAR)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-sand px-3 py-1 text-xs font-medium hover:bg-line">
                      Use test no.
                    </button>
                  </div>
                </Field>
                {!otpSent ? (
                  <Button variant="outline" disabled={!aadhaarOk || !name.trim()} onClick={() => setOtpSent(true)}>
                    <KeyRound className="h-4 w-4" /> Send OTP to linked mobile
                  </Button>
                ) : (
                  <Field label="OTP" hint={`Sandbox OTP: ${SANDBOX_OTP}`}>
                    <Input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6-digit OTP" className="max-w-48 font-mono tracking-[0.3em]" />
                  </Field>
                )}
                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(0)}>
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <Button disabled={!aadhaarOk || otp.length !== 6} onClick={() => setStep(2)}>
                    Continue <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="PAN (optional)" hint={panOk ? "Needed for sale listings above ₹50 L." : "Format: ABCDE1234F"}>
                    <Input value={pan} onChange={(e) => setPan(e.target.value.toUpperCase().slice(0, 10))} placeholder="ABCDE1234F" className={cn("font-mono uppercase", !panOk && "border-danger")} />
                  </Field>
                  <Field label="Ownership document">
                    <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
                      <option>e-Khata</option>
                      <option>Sale deed</option>
                      <option>BESCOM bill</option>
                      <option>Property tax receipt</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Owner name printed on the document" hint="We match this against your Aadhaar name.">
                  <Input value={docOwner} onChange={(e) => setDocOwner(e.target.value)} />
                </Field>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-line bg-sand/50 px-6 py-10 text-center transition hover:border-ink/30">
                  <FileUp className="h-7 w-7 text-muted" />
                  <span className="font-medium">{doc ? doc.name : `Upload ${docType} (PDF or photo)`}</span>
                  <span className="text-xs text-muted">Stored privately · max 20 MB</span>
                  <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => setDoc(e.target.files?.[0] ?? null)} />
                </label>
                <button
                  type="button"
                  onClick={() => setDoc(new File([`SANDBOX ${docType}\nOwner: ${docOwner || name}\nThis is a generated sample document for the demo.`], `sample-${docType.toLowerCase().replace(/[^a-z]+/g, "-")}.pdf`, { type: "application/pdf" }))}
                  className="text-sm font-medium text-terra underline-offset-4 hover:underline"
                >
                  No document handy? Use a sample document (sandbox only)
                </button>
                <div className="flex justify-between pt-2">
                  <Button variant="ghost" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" /> Back
                  </Button>
                  <Button disabled={!panOk || !doc || pending} onClick={submit}>
                    {pending ? "Verifying…" : "Verify me"} <ShieldCheck className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && result && (
              <div className="py-4 text-center">
                {result.status === "verified" ? (
                  <>
                    <BadgeCheck className="mx-auto h-14 w-14 text-cubbon" />
                    <h3 className="display mt-4 text-4xl">You’re verified.</h3>
                    <p className="mt-2 text-muted">Ref {result.refId} · Aadhaar ••••{digits.slice(-4)} · name matched on your {docType}</p>
                    <Badge tone="green" className="mt-4">Verified owner badge added to your profile</Badge>
                  </>
                ) : (
                  <>
                    <Clock className="mx-auto h-14 w-14 text-marigold" />
                    <h3 className="display mt-4 text-4xl">Almost there.</h3>
                    <p className="mx-auto mt-2 max-w-md text-muted">The names didn’t match automatically, so our verification desk will review your document. You can start your listing now.</p>
                  </>
                )}
                <div className="mt-8 flex justify-center gap-3">
                  <ButtonLink href="/sell/new">Create your listing</ButtonLink>
                  <ButtonLink href="/seller" variant="outline">
                    Seller dashboard
                  </ButtonLink>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
