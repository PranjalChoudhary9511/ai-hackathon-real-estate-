-- Email delivery state for leads: double opt-in, unsubscribe, last send (digests + throttling).
alter table leads add column if not exists confirmed_at timestamptz;
alter table leads add column if not exists unsubscribed_at timestamptz;
alter table leads add column if not exists last_sent_at timestamptz;
create index if not exists leads_active_alerts_idx on leads (kind) where confirmed_at is not null and unsubscribed_at is null;
