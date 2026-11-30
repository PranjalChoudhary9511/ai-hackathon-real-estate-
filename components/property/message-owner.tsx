"use client";

import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { startPropertyChatAction } from "@/app/actions/messages";
import { Button } from "@/components/ui/button";
import { useFunnel } from "@/lib/stores/funnel";

export function MessageOwner({ propertyId, label = "Message owner", variant = "outline" }: { propertyId: string; label?: string; variant?: "outline" | "primary" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      className="w-full"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await startPropertyChatAction(propertyId);
          if (r.needsLogin) return useFunnel.getState().openAuth("message", { pending: { kind: "message", propertyId } });
          if (r.error) return void toast.error(r.error);
          if (r.conversationId) router.push(`/messages/${r.conversationId}`);
        })
      }
    >
      <MessageCircle className="h-4 w-4" /> {pending ? "Opening chat…" : label}
    </Button>
  );
}
