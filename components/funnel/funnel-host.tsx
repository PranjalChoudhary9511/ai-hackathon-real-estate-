"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { toast } from "sonner";
import { mergeGuestFavoritesAction } from "@/app/actions/funnel";
import { startPropertyChatAction } from "@/app/actions/messages";
import { useFunnel } from "@/lib/stores/funnel";
import { AuthSheet } from "./auth-sheet";
import { Nudge } from "./nudge";

/** Mounted once in the root layout. Owns the auth sheet, the slide-in nudge and the post-sign-in hand-off. */
export function FunnelHost({ userId }: { userId: string | null }) {
  const router = useRouter();

  useEffect(() => {
    const s = useFunnel.getState();
    s.setAuthed(!!userId);
    if (!userId) return;
    s.closeAuth();

    // Carry the guest shortlist into the account so nothing they did is lost.
    const guest = s.guestSaved.map((g) => g.id);
    if (guest.length) {
      void mergeGuestFavoritesAction(guest).then(({ added }) => {
        useFunnel.getState().clearGuest();
        if (added) {
          toast.success(`${added} saved home${added === 1 ? "" : "s"} moved to your account`, { action: { label: "View", onClick: () => router.push("/dashboard/saved") } });
          router.refresh();
        }
      });
    }

    // Pick up exactly where they left off. (A pending visit is restored by the visit booker itself.)
    const chat = s.takePending("message");
    if (chat) {
      toast.success("You're in. Your chat with the owner is one tap away.", {
        duration: 10000,
        action: {
          label: "Open chat",
          onClick: () => void startPropertyChatAction(chat.propertyId).then((r) => r.conversationId && router.push(`/messages/${r.conversationId}`)),
        },
      });
    }
  }, [userId, router]);

  return (
    <>
      <AuthSheet />
      <Suspense>
        <Nudge />
      </Suspense>
    </>
  );
}
