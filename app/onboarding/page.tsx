import type { Metadata } from "next";
import { ProfileBuilder } from "@/components/people/profile-builder";
import { aiEnabled } from "@/lib/ai";
import { requireUser } from "@/lib/auth";
import { commuteSlugFor, getLifestyle } from "@/lib/data/people";
import { fromProfile } from "@/lib/profile/schema";

export const metadata: Metadata = { title: "Your profile" };

export default async function OnboardingPage() {
  const user = await requireUser("/onboarding");
  const lp = await getLifestyle(user.id);
  const initial = fromProfile(lp, commuteSlugFor(lp));
  if (!lp && user.avatar_url) initial.photos = [user.avatar_url];
  return (
    <main className="bg-sand/40 pb-20 pt-16 md:pt-[72px]">
      <div className="container-x pt-10">
        <p className="eyebrow">Your lifestyle profile</p>
        <h1 className="display mt-2 text-4xl md:text-6xl">
          Tell us how you <em>live</em>.
        </h1>
        <p className="mt-3 max-w-2xl text-muted">Fill the form or just chat — either way it powers flatmate matching, family recommendations and the “your fit” score on every listing. Everything is optional, and we never ask about caste or religion.</p>
        <div className="mt-8">
          <ProfileBuilder initial={initial} avatar={user.avatar_url} firstName={user.full_name.split(" ")[0] ?? "there"} aiEnabled={aiEnabled()} />
        </div>
      </div>
    </main>
  );
}
