-- Profile fields people can edit themselves: brand/company, website, city and a short "about".
-- Idempotent. Also applied automatically at build time (lib/db/apply-schema.ts → ensureProfileFields).
alter table public.profiles add column if not exists company text;
alter table public.profiles add column if not exists website text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists about text;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
notify pgrst, 'reload schema';
