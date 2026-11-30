-- Funnel lead capture: guests who ask for search alerts or an owner rent estimate.
-- Written only by the server (service role); no public policies, so the anon key can't read emails.
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  kind text not null check (kind in ('search_alert', 'owner_estimate')),
  params jsonb not null default '{}',
  source text not null default '/',
  user_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists leads_email_idx on leads (lower(email));
alter table leads enable row level security;
