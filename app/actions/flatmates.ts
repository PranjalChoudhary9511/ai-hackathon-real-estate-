"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { recordSwipe, startFlatmateChat, undoLastSwipe } from "@/lib/data/people";
import type { Swipe } from "@/lib/types";

export async function swipeAction(targetId: string, direction: Swipe["direction"]) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  if (!["like", "pass", "superlike"].includes(direction)) return { error: "Bad swipe." };
  const res = await recordSwipe(u, targetId, direction);
  if ("matched" in res && res.matched) {
    revalidatePath("/flatmates/matches");
    revalidatePath("/messages");
  }
  return res;
}

export async function undoSwipeAction() {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  return undoLastSwipe(u);
}

export async function startFlatmateChatAction(targetId: string): Promise<{ conversationId?: string; error?: string }> {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const res = await startFlatmateChat(u, targetId);
  if (res.conversationId) revalidatePath("/messages");
  return res;
}
