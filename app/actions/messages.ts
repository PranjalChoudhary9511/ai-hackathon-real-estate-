"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { getThread, sendMessage, shareContact, startPropertyChat } from "@/lib/data/messages";

export async function startPropertyChatAction(propertyId: string): Promise<{ conversationId?: string; needsLogin?: boolean; error?: string }> {
  const u = await getUser();
  if (!u) return { needsLogin: true };
  const res = await startPropertyChat(u, propertyId);
  if (res.conversationId) revalidatePath("/messages");
  return res;
}

export async function sendMessageAction(conversationId: string, body: string) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const res = await sendMessage(u, conversationId, body);
  revalidatePath("/messages");
  return res;
}

export async function getThreadAction(conversationId: string) {
  const u = await getUser();
  if (!u) return null;
  return getThread(u, conversationId);
}

export async function shareContactAction(conversationId: string) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  return shareContact(u, conversationId);
}
