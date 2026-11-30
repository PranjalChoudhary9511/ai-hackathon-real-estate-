import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser("/dashboard/account");
  return (
    <div className="max-w-xl">
      <p className="eyebrow">Your details</p>
      <h2 className="display mt-1 text-4xl">Account</h2>
      <p className="mt-2 text-muted">These are saved to your account, so they&apos;re here every time you log in. Your phone number is never shown to anyone until you choose to share it.</p>
      <AccountForm
        initial={{ name: user.full_name, email: user.email ?? "", phone: user.phone ?? "", avatar: user.avatar_url }}
        roles={user.roles}
        kyc={user.kyc_status}
        since={user.created_at}
      />
    </div>
  );
}
