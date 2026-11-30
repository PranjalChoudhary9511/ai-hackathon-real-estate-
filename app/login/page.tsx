import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { AuthForms } from "./auth-forms";
import { HERO_IMAGE } from "@/lib/seed/media";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage(props: PageProps<"/login">) {
  const sp = await props.searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  const mode = sp.mode === "signup" ? "signup" : "login";
  const role = sp.role === "seller" ? "seller" : "seeker";
  if (await getUser()) redirect(next || "/dashboard");
  return (
    <main className="grid min-h-[calc(100vh)] pt-16 md:pt-[72px] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="eyebrow !text-white/70">Every Space · Bangalore</p>
          <h2 className="display mt-3 text-6xl">
            Walk in <em>before</em> you visit.
          </h2>
          <p className="mt-4 max-w-md text-white/80">120+ verified data points, 360° tours of every room and direct chats with verified owners — no brokers, no surprises.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12 md:px-10">
        <AuthForms next={next} initialMode={mode} initialRole={role} error={typeof sp.error === "string" ? sp.error : undefined} />
      </div>
    </main>
  );
}
