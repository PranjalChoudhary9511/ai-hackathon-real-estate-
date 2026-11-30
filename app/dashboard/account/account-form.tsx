"use client";

import { BadgeCheck, Camera, Loader2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateAccountAction } from "@/app/actions/account";
import { uploadProfilePhotoAction } from "@/app/actions/profile";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatar, Badge, Field, Input } from "@/components/ui/primitives";

export function AccountForm({ initial, roles, kyc, since }: { initial: { name: string; email: string; phone: string; avatar: string | null }; roles: string[]; kyc: string; since: string }) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const dirty = name !== initial.name || phone !== initial.phone || avatar !== initial.avatar;

  async function pick(f: File | undefined) {
    if (!f) return;
    setUploading(true);
    const fd = new FormData();
    fd.set("file", f);
    const r = await uploadProfilePhotoAction(fd);
    setUploading(false);
    if (r.url) setAvatar(r.url);
    else toast.error(r.error ?? "Upload failed.");
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await updateAccountAction({ name, phone, avatar_url: avatar });
      if (r.error) toast.error(r.error);
      else toast.success("Saved");
    });
  }

  return (
    <form onSubmit={save} className="mt-8 space-y-5 rounded-[16px] border border-line bg-white p-6">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar src={avatar} name={name || "?"} size={72} />
          <button type="button" onClick={() => file.current?.click()} aria-label="Change photo" className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-line bg-white shadow-sm hover:bg-sand">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input ref={file} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {roles.includes("seller") && <Badge tone="terra">Owner</Badge>}
          {roles.includes("seeker") && <Badge>Home seeker</Badge>}
          {kyc === "verified" && <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" /> Verified</Badge>}
        </div>
      </div>
      <Field label="Full name">
        <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
      </Field>
      <Field label="Email" hint="This is your login. It can't be changed here.">
        <Input value={initial.email} readOnly disabled />
      </Field>
      <Field label="Mobile">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
      </Field>
      <p className="text-xs text-muted">Member since {new Date(since).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={pending || !dirty}>{pending ? "Saving…" : "Save changes"}</Button>
        <ButtonLink href="/onboarding" variant="outline">Edit lifestyle profile</ButtonLink>
        {roles.includes("seller") && <ButtonLink href="/seller" variant="outline">Seller dashboard</ButtonLink>}
      </div>
    </form>
  );
}
