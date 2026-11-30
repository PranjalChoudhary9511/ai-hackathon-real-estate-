"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

/** Shared save-and-advance behaviour for wizard steps. */
export function useStepSave(id: string, step: number) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const run = (fn: () => Promise<{ error?: string } | undefined | void>, advance: boolean) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (r && "error" in r && r.error) {
        setError(r.error);
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      if (advance) router.push(`/sell/new/${id}/${step + 1}`);
      else {
        toast.success("Draft saved");
        router.refresh();
      }
    });
  };
  return { pending, error, saved, run, setError };
}
