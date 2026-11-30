import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ThreadView } from "@/components/people/thread-view";
import { requireUser } from "@/lib/auth";
import { getThread } from "@/lib/data/messages";

export const metadata: Metadata = { title: "Chat" };

export default async function ThreadPage(props: PageProps<"/messages/[id]">) {
  const { id } = await props.params;
  const user = await requireUser(`/messages/${id}`);
  const thread = await getThread(user, id);
  if (!thread) notFound();
  return (
    <main className="bg-sand/40 pb-10 pt-16 md:pt-[72px]">
      <div className="container-x max-w-4xl pt-6">
        <ThreadView initial={thread} meId={user.id} />
      </div>
    </main>
  );
}
