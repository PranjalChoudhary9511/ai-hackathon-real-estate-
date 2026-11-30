# Basera — Every home, fully seen

Interactive virtual property platform for **Bangalore**: rent, buy, sell and lease homes, offices and coworking, with 120+ verified facts per listing, 360° room-by-room tours synced to an interactive floor plan, a 3D neighbourhood simulation, Hinge-style flatmate matching, family-fit scoring, and self-serve visit booking. No brokers.

## Run it locally (zero config)

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Without any keys the app runs on a **local JSON database** (`.data/db.json`), seeded automatically with 66 Bangalore localities, ~135 listings (rent, sale, PG/co-living, offices, coworking), 360° tours, floor plans, 120+ metrics per listing, ~150 flatmate profiles and demo conversations. Delete `.data/` to reseed.

**Demo accounts** (password `basera-demo-2026`, or use the one-click buttons on `/login`):

| Role | Email |
|---|---|
| Home seeker | `seeker@basera.demo` |
| Verified owner | `owner@basera.demo` |
| Verification desk (admin) | `ops@basera.demo` |

## Switch to Supabase

1. Create a Supabase project (Mumbai region recommended).
2. In the SQL editor, run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) (tables, triggers, RLS policies, storage buckets, realtime).
3. Copy `.env.example` → `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. `pnpm seed` — creates the three demo auth users and loads all seed data.
5. Restart `pnpm dev`. The app detects the keys and uses Supabase for auth, data and storage.

## Optional: Claude

Set `ANTHROPIC_API_KEY` to power the profile-builder concierge chat (tool use fills the profile form live) and AI photo tagging in the listing wizard (room detection + quality checks). Both have deterministic offline fallbacks, so the demo works without a key.

## Optional: email (alerts + owner estimates)

Set `RESEND_API_KEY` and `EMAIL_FROM` (a sender on a domain verified in Resend) to send real email. Without a key, every email is written to `.data/outbox/` and can be previewed at **`/dev-outbox`**.

- **Search alerts** are double opt-in: guests get a confirmation email (with what matches right now) and nothing else until they click it. Signed-in users who tap "Save search & alert me" are opted in directly.
- **Instant alerts** go out when a listing goes live (admin approval or relist). **Daily digests** run from `/api/cron/alerts` (scheduled in `vercel.json`, protected by `CRON_SECRET`).
- Every email has a one-click unsubscribe (`List-Unsubscribe` + `/alerts` page). Sign-up emails are capped at 3 per address per day.
- Supabase: run `supabase/migrations/0002_funnels.sql` and `0003_lead_emails.sql`.

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel (framework: Next.js, package manager: pnpm).
2. Add the same environment variables (Supabase keys, `AUTH_SECRET`, optional `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SITE_URL`).
3. Deploy. Use Supabase in production — the JSON store is in-memory on serverless.

## Architecture

- **Next.js 16** App Router, server components + server actions, Turbopack, `proxy.ts` for Supabase session refresh.
- **Data layer** `lib/db` — one small `Driver` interface with two implementations: Supabase (service role, authorization enforced in `lib/data/*` and backed by RLS) and a local JSON store. Domain logic lives in `lib/data/*` and is shared by both.
- **Design system** — tokens in `app/globals.css` (Instrument Serif + Figtree, ink / sand / terracotta), `motion` for animation.
- **360° tours** — Photo Sphere Viewer 5 + virtual-tour plugin; CC0 panoramas from Poly Haven for seeded listings, owners can upload phone photo-spheres.
- **Maps** — MapLibre GL 6 + OpenFreeMap (no key), 3D extruded buildings, POI layers.
- **Seed** — deterministic generator in `lib/seed/generate.ts`, used by both the JSON store and `pnpm seed`.

## Product principles

- Every metric shows whether it was verified on site and when; listings not re-confirmed by the owner in 14 days are hidden.
- Photos and 360° scenes carry capture dates; renders are labelled "Representative".
- Phone numbers stay hidden until both sides opt in; no token payments before visits.
- No caste or religion filters — by design. Practical needs (diet, veg-only kitchen, prayer space, languages) are opt-in traits.
