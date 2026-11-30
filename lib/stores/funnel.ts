"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Funnel state: the guest shortlist, recently viewed homes, and popup frequency caps.
 *
 * Ground rules (kept here so every nudge follows them):
 *  - Value first: guests can save, browse and get estimates without an account.
 *  - One interruption per session at most; a dismissed nudge stays quiet for days.
 *  - Every popup has a visible close button and a neutral "Not now" — no guilt copy.
 *  - Urgency and social proof use real numbers only, never invented timers or counts.
 */

export interface FunnelItem {
  id: string;
  slug: string;
  title: string;
  photo: string;
  price: number;
  intent: string;
  category: string;
  bhk?: number;
  locality?: { slug: string; name: string };
}

export type AuthReason = "save" | "shortlist" | "visit" | "message" | "alert" | "header";
export type NudgeId = "auth_shortlist" | "alert" | "estimate";

/**
 * What the visitor was doing when we asked them to sign in, so we can hand it back
 * afterwards. Kept for 30 minutes and survives a reload (e.g. the /login fallback).
 */
export type Pending =
  | { kind: "visit"; propertyId: string; startsAt: string; mode: "in_person" | "video"; party: number; notes: string; at: number }
  | { kind: "message"; propertyId: string; at: number };
type PendingInput = Pending extends infer P ? (P extends Pending ? Omit<P, "at"> : never) : never;
const PENDING_TTL = 30 * 60000;

interface FunnelState {
  /* persisted */
  guestSaved: FunnelItem[];
  recent: FunnelItem[];
  /** nudge id → last time shown (ms). */
  shownAt: Partial<Record<NudgeId, number>>;
  /** nudge id → converted (never show again). */
  converted: Partial<Record<NudgeId, boolean>>;
  pending: Pending | null;

  /* session only */
  authed: boolean;
  auth: { open: boolean; reason: AuthReason; mode: "login" | "signup" };
  interruptedThisSession: boolean;
  viewsThisSession: number;

  setAuthed: (v: boolean) => void;
  openAuth: (reason: AuthReason, opts?: { mode?: "login" | "signup"; pending?: PendingInput }) => void;
  closeAuth: () => void;
  /** Returns and clears the pending action if it matches and is still fresh. */
  takePending: <K extends Pending["kind"]>(kind: K, propertyId?: string) => Extract<Pending, { kind: K }> | null;

  toggleGuest: (item: FunnelItem) => boolean;
  clearGuest: () => void;
  pushRecent: (item: FunnelItem) => void;

  /** Ask permission to show a nudge; records it as shown when granted. */
  claimNudge: (id: NudgeId, cooldownDays: number) => boolean;
  markShown: (id: NudgeId) => void;
  markConverted: (id: NudgeId) => void;
}

const DAY = 86400000;

export const useFunnel = create<FunnelState>()(
  persist(
    (set, get) => ({
      guestSaved: [],
      recent: [],
      shownAt: {},
      converted: {},
      pending: null,

      authed: false,
      auth: { open: false, reason: "header", mode: "signup" },
      interruptedThisSession: false,
      viewsThisSession: 0,

      setAuthed: (authed) => set({ authed }),
      openAuth: (reason, opts) =>
        set({
          auth: { open: true, reason, mode: opts?.mode ?? (reason === "header" ? "login" : "signup") },
          pending: opts?.pending ? ({ ...opts.pending, at: Date.now() } as Pending) : get().pending,
          interruptedThisSession: true,
        }),
      closeAuth: () => set({ auth: { ...get().auth, open: false } }),
      takePending: (kind, propertyId) => {
        const p = get().pending;
        if (!p || p.kind !== kind || (propertyId && p.propertyId !== propertyId)) return null;
        set({ pending: null });
        return Date.now() - p.at < PENDING_TTL ? (p as Extract<Pending, { kind: typeof kind }>) : null;
      },

      toggleGuest: (item) => {
        const has = get().guestSaved.some((i) => i.id === item.id);
        set({ guestSaved: has ? get().guestSaved.filter((i) => i.id !== item.id) : [item, ...get().guestSaved].slice(0, 50) });
        return !has;
      },
      clearGuest: () => set({ guestSaved: [] }),
      pushRecent: (item) =>
        set({
          recent: [item, ...get().recent.filter((i) => i.id !== item.id)].slice(0, 8),
          viewsThisSession: get().viewsThisSession + 1,
        }),

      claimNudge: (id, cooldownDays) => {
        const s = get();
        if (s.interruptedThisSession || s.auth.open || s.converted[id]) return false;
        const last = s.shownAt[id];
        if (last && Date.now() - last < cooldownDays * DAY) return false;
        set({ shownAt: { ...s.shownAt, [id]: Date.now() }, interruptedThisSession: true });
        return true;
      },
      markShown: (id) => set({ shownAt: { ...get().shownAt, [id]: Date.now() } }),
      markConverted: (id) => set({ converted: { ...get().converted, [id]: true } }),
    }),
    {
      name: "basera-funnel",
      partialize: (s) => ({ guestSaved: s.guestSaved, recent: s.recent, shownAt: s.shownAt, converted: s.converted, pending: s.pending }),
    },
  ),
);
