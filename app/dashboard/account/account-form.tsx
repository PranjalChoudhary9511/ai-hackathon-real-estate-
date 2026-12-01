"use client";

import { BadgeCheck, Camera, Globe, Loader2, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateAccountAction } from "@/app/actions/account";
import { uploadProfilePhotoAction } from "@/app/actions/profile";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Badge, Field, Input, Textarea } from "@/components/ui/primitives";

export interface AccountInitial {
  name: string;
  email: string;
  phone: string;
  avatar: string | null;
  company: string;
  website: string;
  city: string;
  about: string;
}

export function AccountForm({ initial, roles, kyc, since }: { initial: AccountInitial; roles: string[]; kyc: string; since: string }) {
  // `saved` is what the database has; `v` is what's on screen. Save is enabled only when they differ.
  const [saved, setSaved] = useState(initial);
  const [v, setV] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof AccountInitial>(k: K) => (val: AccountInitial[K]) => setV((s) => ({ ...s, [k]: val }));
  const dirty = (Object.keys(v) as (keyof AccountInitial)[]).some((k) => v[k] !== saved[k]);

  async function pick(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    const fd = new FormData();
    fd.set("file", f);
    const r = await uploadProfilePhotoAction(fd);
    setUploading(false);
    if (r.url) {
      set("avatar")(r.url);
      toast.success("Logo uploaded — press Save changes to keep it.");
    } else toast.error(r.error ?? "Upload failed.");
    if (file.current) file.current.value = "";
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await updateAccountAction({ name: v.name, phone: v.phone, avatar_url: v.avatar, company: v.company, website: v.website, city: v.city, about: v.about });
      if (r.error) return void toast.error(r.error);
      const next = { ...v, website: r.website ?? "" };
      setV(next);
      setSaved(next);
      toast.success("Profile saved");
    });
  }

  return (
    <form onSubmit={save} className="space-y-6 rounded-[16px] border border-line bg-white p-5 md:p-7">
      <div className="flex flex-wrap items-center gap-5">
        <div className="relative">
          <Avatar src={v.avatar} name={v.name || "?"} size={96} />
          <button type="button" onClick={() => file.current?.click()} aria-label="Change logo" className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border border-line bg-white shadow-sm hover:bg-sand">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {roles.includes("seller") && <Badge tone="terra">Owner</Badge>}
            {roles.includes("seeker") && <Badge>Home seeker</Badge>}
            {kyc === "verified" && <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" /> Verified</Badge>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()} disabled={uploading}>{v.avatar ? "Change logo" : "Upload logo"}</Button>
            {v.avatar && (
              <Button type="button" variant="ghost" size="sm" onClick={() => set("avatar")(null)}>
                <Trash2 className="h-4 w-4" /> Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-muted">Your logo or photo shows next to your name on listings and in chat. PNG, JPG or WebP, up to 5 MB.</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name">
          <Input value={v.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" required maxLength={80} />
        </Field>
        <Field label="Email" hint="This is your login. It can't be changed here.">
          <Input value={initial.email} readOnly disabled />
        </Field>
        <Field label="Mobile" hint="Never shown to anyone until you choose to share it.">
          <Input value={v.phone} onChange={(e) => set("phone")(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
        </Field>
        <Field label="City">
          <Input value={v.city} onChange={(e) => set("city")(e.target.value)} autoComplete="address-level2" placeholder="Bengaluru" maxLength={60} />
        </Field>
        <Field label="Company or brand" hint="Shown on your listings if you're an owner or agent.">
          <Input value={v.company} onChange={(e) => set("company")(e.target.value)} autoComplete="organization" placeholder="Your company (optional)" maxLength={80} />
        </Field>
        <Field label="Website" hint="Visitors can open this from your listings.">
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={v.website} onChange={(e) => set("website")(e.target.value)} type="text" inputMode="url" autoComplete="url" placeholder="yourbrand.com" maxLength={200} className="pl-9" />
          </div>
        </Field>
      </div>
      <Field label="About you" hint={`${v.about.length}/500`}>
        <Textarea value={v.about} onChange={(e) => set("about")(e.target.value.slice(0, 500))} rows={4} placeholder="A line or two about you or your business." />
      </Field>

      <p className="text-xs text-muted">Member since {new Date(since).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={pending || uploading || !dirty}>{pending ? "Saving…" : "Save changes"}</Button>
        {dirty && !pending && <Button type="button" variant="ghost" onClick={() => setV(saved)}>Discard</Button>}
        {roles.includes("seller") && <ButtonLink href="/seller" variant="outline">Seller dashboard</ButtonLink>}
      </div>
    </form>
  );
}
