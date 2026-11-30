import { requireUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/primitives";
import { DashboardNav } from "./nav";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireUser("/dashboard");
  return (
    <main className="bg-sand/40 pb-24 pt-16 md:pt-[72px]">
      <div className="border-b border-line bg-white">
        <div className="container-x flex flex-col gap-5 pt-8 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatar_url} name={user.full_name} size={56} />
            <div>
              <p className="eyebrow">Your Every Space</p>
              <h1 className="display text-4xl md:text-5xl">Hi, {user.full_name.split(" ")[0]}</h1>
            </div>
          </div>
        </div>
        <div className="container-x mt-6">
          <DashboardNav />
        </div>
      </div>
      <div className="container-x pt-8">{children}</div>
    </main>
  );
}
