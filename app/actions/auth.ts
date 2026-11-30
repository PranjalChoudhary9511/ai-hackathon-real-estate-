"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { signIn, signOut, signUp } from "@/lib/auth";
import { DEMO } from "@/lib/seed/generate";
import type { Role } from "@/lib/types";

export type AuthState = { error?: string; switchTo?: "login" | "signup" } | undefined;

function safeNext(n: FormDataEntryValue | null, fallback: string) {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}

export async function loginAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const res = await signIn(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""));
  if (res.error) return { error: res.error, switchTo: "signup" };
  revalidatePath("/", "layout");
  redirect(safeNext(fd.get("next"), "/dashboard"));
}

export async function signupAction(_: AuthState, fd: FormData): Promise<AuthState> {
  const role = (fd.get("role") === "seller" ? "seller" : "seeker") as Role;
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return { error: "Tell us your name." };
  const res = await signUp({
    name,
    email: String(fd.get("email") ?? ""),
    password: String(fd.get("password") ?? ""),
    phone: String(fd.get("phone") ?? ""),
    role,
  });
  if (res.error) return { error: res.error, switchTo: res.switchTo };
  revalidatePath("/", "layout");
  // Sellers go straight to listing; seekers to their profile so flatmate matching works right away.
  redirect(safeNext(fd.get("next"), role === "seller" ? "/sell/verify" : "/onboarding"));
}

export async function demoLoginAction(fd: FormData) {
  const who = String(fd.get("who"));
  const email = who === "seller" ? DEMO.seller.email : who === "admin" ? DEMO.admin.email : DEMO.seeker.email;
  const res = await signIn(email, DEMO.password);
  if (res.error) redirect(`/login?error=${encodeURIComponent("Demo accounts aren't set up on this database yet.")}`);
  revalidatePath("/", "layout");
  redirect(safeNext(fd.get("next"), who === "seller" ? "/seller" : who === "admin" ? "/admin" : "/dashboard"));
}

export async function logoutAction() {
  await signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
