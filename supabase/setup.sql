-- Every Space / Basera: full database setup (migrations 0001-0003 in one paste).
-- Supabase dashboard → SQL Editor → New query → paste this whole file → Run. Run it once on an empty project.

-- Every Space schema · Supabase / Postgres
-- Run in the Supabase SQL editor (or `supabase db push`). Then `pnpm seed`.

create extension if not exists pgcrypto;

-- ───────────── people ─────────────
create table if not exists profiles (
  id uuid primary key,
  email text,
  full_name text not null default '',
  avatar_url text,
  phone text,
  roles text[] not null default '{seeker}',
  kyc_status text not null default 'none',
  response_rate int not null default 100,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  company text,
  website text,
  city text,
  about text
);

create table if not exists lifestyle_profiles (
  user_id uuid primary key references profiles(id) on delete cascade,
  traits jsonb not null default '{}',
  dealbreakers jsonb not null default '{}',
  weights jsonb not null default '{}',
  budget_min int not null default 0,
  budget_max int not null default 0,
  preferred_localities text[] not null default '{}',
  move_in_date date,
  looking_for_flatmate boolean not null default true,
  women_only boolean not null default false,
  bio text not null default '',
  photos text[] not null default '{}',
  completeness int not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists family_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  relation text not null,
  age int,
  avatar_color text not null default '#c2562f',
  traits jsonb not null default '{}',
  needs jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ───────────── places ─────────────
create table if not exists localities (
  id text primary key,
  slug text unique not null,
  name text not null,
  zone text not null,
  lat double precision not null,
  lng double precision not null,
  avg_rent_2bhk int not null,
  avg_price_sqft int not null,
  metro_station text,
  metro_line text,
  metro_km double precision not null,
  flood_risk text not null,
  water_score int not null,
  power_score int not null,
  aqi int not null,
  blurb text not null,
  image_url text not null
);

create table if not exists pois (
  id uuid primary key default gen_random_uuid(),
  locality_id text not null references localities(id) on delete cascade,
  category text not null,
  name text not null,
  lat double precision not null,
  lng double precision not null
);
create index if not exists pois_locality_idx on pois(locality_id);

-- ───────────── listings ─────────────
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  slug text unique not null,
  title text not null,
  intent text not null check (intent in ('rent','sale','lease')),
  category text not null,
  locality_id text not null references localities(id),
  address text not null default '',
  lat double precision not null,
  lng double precision not null,
  price bigint not null default 0,
  deposit_months int not null default 0,
  maintenance int not null default 0,
  area_sqft int not null default 0,
  bhk int not null default 0,
  bathrooms int not null default 0,
  balconies int not null default 0,
  floor int not null default 0,
  total_floors int not null default 0,
  furnishing text not null default 'semi',
  facing text not null default '',
  age_years int not null default 0,
  available_from date not null default current_date,
  tenant_pref text not null default 'any',
  seats int,
  rera_id text,
  khata text,
  status text not null default 'draft' check (status in ('draft','pending_review','live','rented','sold','archived','rejected')),
  reject_reason text,
  verified_at timestamptz,
  last_confirmed_at timestamptz,
  cover_url text not null default '',
  description text not null default '',
  highlights text[] not null default '{}',
  view_count int not null default 0,
  is_new_project boolean not null default false,
  wizard_step int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists properties_status_idx on properties(status);
create index if not exists properties_owner_idx on properties(owner_id);
create index if not exists properties_locality_idx on properties(locality_id);

create table if not exists property_metrics (
  property_id uuid not null references properties(id) on delete cascade,
  key text not null,
  value jsonb,
  verified boolean not null default false,
  verified_by text,
  verified_at timestamptz,
  primary key (property_id, key)
);
create index if not exists property_metrics_key_idx on property_metrics(key);

create table if not exists property_media (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  kind text not null,
  url text not null,
  room text,
  is_representative boolean not null default false,
  captured_at timestamptz,
  ai_tags jsonb,
  quality jsonb,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists property_media_prop_idx on property_media(property_id);

create table if not exists tour_scenes (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  room text not null,
  pano_url text not null,
  thumb_url text not null,
  initial_yaw double precision not null default 0,
  links jsonb not null default '[]',
  captured_at timestamptz,
  sort int not null default 0
);
create index if not exists tour_scenes_prop_idx on tour_scenes(property_id);

create table if not exists floor_plans (
  property_id uuid primary key references properties(id) on delete cascade,
  width int not null default 100,
  height int not null default 70,
  rooms jsonb not null default '[]'
);

create table if not exists project_updates (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  date timestamptz not null,
  title text not null,
  body text not null default '',
  image_url text not null default '',
  progress int not null default 0
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  author_name text not null,
  rating int not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ───────────── visits ─────────────
create table if not exists visit_slots (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  weekday int not null,
  start_time text not null,
  end_time text not null
);

create table if not exists visits (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  seeker_id uuid not null references profiles(id) on delete cascade,
  starts_at timestamptz not null,
  mode text not null default 'in_person',
  status text not null default 'requested',
  party_size int not null default 1,
  notes text not null default '',
  proposed_at timestamptz,
  assigned_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists visits_prop_idx on visits(property_id);
create index if not exists visits_seeker_idx on visits(seeker_id);

-- ───────────── engagement ─────────────
create table if not exists favorites (
  user_id uuid not null references profiles(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  params jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists swipes (
  swiper_id uuid not null references profiles(id) on delete cascade,
  target_id uuid not null references profiles(id) on delete cascade,
  direction text not null,
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id)
);

create table if not exists matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references profiles(id) on delete cascade,
  user_b uuid not null references profiles(id) on delete cascade,
  score int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  property_id uuid references properties(id) on delete set null,
  participants uuid[] not null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on messages(conversation_id, created_at);

create table if not exists contact_shares (
  conversation_id uuid not null references conversations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists kyc_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  method text not null,
  full_name text not null,
  aadhaar_last4 text not null,          -- never the full number
  pan_masked text,
  ref_id text not null,
  doc_type text,
  doc_url text,
  doc_name_match boolean not null default false,
  status text not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Local-only table kept for schema parity with the JSON driver (unused with Supabase Auth)
create table if not exists credentials (
  user_id uuid primary key,
  email text unique not null,
  password_hash text not null
);

-- ───────────── triggers ─────────────
-- Create a profile row whenever someone signs up through Supabase Auth.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Mutual like → match
create or replace function public.handle_swipe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.direction in ('like','superlike') and exists (
    select 1 from swipes where swiper_id = new.target_id and target_id = new.swiper_id and direction in ('like','superlike')
  ) and not exists (
    select 1 from matches where (user_a = new.swiper_id and user_b = new.target_id) or (user_a = new.target_id and user_b = new.swiper_id)
  ) then
    insert into matches (user_a, user_b) values (new.swiper_id, new.target_id);
  end if;
  return new;
end $$;
drop trigger if exists on_swipe on swipes;
create trigger on_swipe after insert on swipes for each row execute function public.handle_swipe();

-- ───────────── row level security ─────────────
-- The Next.js server uses the service role and enforces ownership in lib/data/*.
-- These policies protect any direct client access (anon key, Realtime).
create or replace function public.is_admin() returns boolean language sql stable as $$
  select exists (select 1 from profiles where id = auth.uid() and 'admin' = any(roles));
$$;

alter table profiles enable row level security;
alter table lifestyle_profiles enable row level security;
alter table family_members enable row level security;
alter table localities enable row level security;
alter table pois enable row level security;
alter table properties enable row level security;
alter table property_metrics enable row level security;
alter table property_media enable row level security;
alter table tour_scenes enable row level security;
alter table floor_plans enable row level security;
alter table project_updates enable row level security;
alter table reviews enable row level security;
alter table visit_slots enable row level security;
alter table visits enable row level security;
alter table favorites enable row level security;
alter table saved_searches enable row level security;
alter table swipes enable row level security;
alter table matches enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table contact_shares enable row level security;
alter table kyc_verifications enable row level security;
alter table credentials enable row level security; -- no policies: service role only

-- public reference data
create policy "localities readable" on localities for select using (true);
create policy "pois readable" on pois for select using (true);
create policy "profiles readable" on profiles for select using (true);
create policy "own profile writable" on profiles for update using (id = auth.uid());

-- listings: public sees live ones, owners manage their own, admins moderate
create policy "live listings readable" on properties for select using (status = 'live' or owner_id = auth.uid() or is_admin());
create policy "owners insert listings" on properties for insert with check (owner_id = auth.uid());
create policy "owners update listings" on properties for update using (owner_id = auth.uid() or is_admin());
create policy "owners delete listings" on properties for delete using (owner_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['property_metrics','property_media','tour_scenes','floor_plans','project_updates','visit_slots','reviews'] loop
    execute format($f$create policy "%1$s readable" on %1$s for select using (
      exists (select 1 from properties p where p.id = %1$s.property_id and (p.status = 'live' or p.owner_id = auth.uid() or is_admin())))$f$, t);
    execute format($f$create policy "%1$s owner write" on %1$s for all using (
      exists (select 1 from properties p where p.id = %1$s.property_id and (p.owner_id = auth.uid() or is_admin())))$f$, t);
  end loop;
end $$;

create policy "own lifestyle" on lifestyle_profiles for all using (user_id = auth.uid());
create policy "lifestyle readable by members" on lifestyle_profiles for select using (auth.uid() is not null);
create policy "own family" on family_members for all using (owner_id = auth.uid());
create policy "own favorites" on favorites for all using (user_id = auth.uid());
create policy "own saved searches" on saved_searches for all using (user_id = auth.uid());
create policy "own swipes" on swipes for all using (swiper_id = auth.uid());
create policy "own matches" on matches for select using (auth.uid() in (user_a, user_b));
create policy "own kyc" on kyc_verifications for select using (user_id = auth.uid() or is_admin());

create policy "visits: seeker or owner" on visits for select using (
  seeker_id = auth.uid() or is_admin() or exists (select 1 from properties p where p.id = visits.property_id and p.owner_id = auth.uid()));
create policy "visits: seeker creates" on visits for insert with check (seeker_id = auth.uid());
create policy "visits: parties update" on visits for update using (
  seeker_id = auth.uid() or is_admin() or exists (select 1 from properties p where p.id = visits.property_id and p.owner_id = auth.uid()));

create policy "conversations: participants" on conversations for select using (auth.uid() = any(participants));
create policy "messages: participants read" on messages for select using (
  exists (select 1 from conversations c where c.id = messages.conversation_id and auth.uid() = any(c.participants)));
create policy "messages: participants write" on messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from conversations c where c.id = messages.conversation_id and auth.uid() = any(c.participants)));
create policy "contact shares: participants" on contact_shares for all using (user_id = auth.uid());

-- Realtime for chat
do $$ begin
  alter publication supabase_realtime add table messages;
exception when others then null; end $$;

-- ───────────── storage ─────────────
insert into storage.buckets (id, name, public) values ('property-media', 'property-media', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('kyc-docs', 'kyc-docs', false) on conflict (id) do nothing;
create policy "media public read" on storage.objects for select using (bucket_id in ('property-media','avatars'));
create policy "media owner write" on storage.objects for insert with check (
  bucket_id in ('property-media','avatars','kyc-docs') and (storage.foldername(name))[1] = auth.uid()::text);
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
-- Landing-page testimonials (the same 16 cards the site shows today), stored in Supabase.
-- Public marketing content: anyone can read; only the service role can write.
create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  sort int not null,
  row_name text not null check (row_name in ('A', 'B')),
  quote text not null,
  name text not null,
  role text not null,
  photo_url text not null,
  rating int not null default 5 check (rating between 1 and 5),
  created_at timestamptz not null default now()
);
alter table testimonials enable row level security;
drop policy if exists "testimonials are public" on testimonials;
create policy "testimonials are public" on testimonials for select using (true);

insert into testimonials (sort, row_name, quote, name, role, photo_url, rating)
select * from (values
  (0, 'A', 'The 360 tour was so accurate that the visit was a formality. And the water hours were exactly as listed — first time that''s happened in five Bangalore moves.', 'Nikita S.', 'Rented a 2 BHK in HSR Layout', 'https://randomuser.me/api/portraits/women/15.jpg', 5),
  (1, 'A', 'We added my parents to the family profile and Every Space surfaced a ground-floor flat near a hospital that we''d never have found by scrolling.', 'Arjun & Diya', 'Bought a 3 BHK in Hebbal', 'https://randomuser.me/api/portraits/men/50.jpg', 5),
  (2, 'A', 'Listed on Saturday, verified by Monday, three serious visits by Wednesday. Not a single broker call.', 'Meera R.', 'Owner, Koramangala', 'https://randomuser.me/api/portraits/women/22.jpg', 5),
  (3, 'A', 'The flatmate match said 94% and honestly it undersold it. Same sleep schedule, same obsession with a clean kitchen.', 'Rohan K.', 'Found a flatmate in Indiranagar', 'https://randomuser.me/api/portraits/men/65.jpg', 5),
  (4, 'A', 'I checked the commute simulation at 9 AM and 6 PM before signing. Saved me from a flat that looked close to my office but wasn''t.', 'Priya V.', 'Rented a 1 BHK in Bellandur', 'https://randomuser.me/api/portraits/women/29.jpg', 5),
  (5, 'A', 'Power backup, khata, RERA — all marked verified with a date. My CA had nothing left to ask.', 'Siddharth M.', 'Bought a 2 BHK in Whitefield', 'https://randomuser.me/api/portraits/men/7.jpg', 5),
  (6, 'A', 'We booked desks for a team of eight in a day. The photos were current, and the seat price was what we actually paid.', 'Kavya N.', 'Founder, team of 8 in HSR', 'https://randomuser.me/api/portraits/women/57.jpg', 5),
  (7, 'A', 'No token amount, no ''sir, one more property only''. I chatted with the owner, visited once and moved in that weekend.', 'Aditya P.', 'Rented a studio in BTM Layout', 'https://randomuser.me/api/portraits/men/69.jpg', 5),
  (8, 'B', 'The fair-price hint told me I was asking ₹4,000 too much. Dropped it, and the flat went in a week instead of sitting for two months.', 'Lakshmi G.', 'Owner, Jayanagar', 'https://randomuser.me/api/portraits/women/99.jpg', 5),
  (9, 'B', 'Veg-only kitchen as an opt-in preference, not a filter on people. That''s exactly how it should work.', 'Harsh & Nidhi', 'Rented a 2 BHK in Malleshwaram', 'https://randomuser.me/api/portraits/men/39.jpg', 5),
  (10, 'B', 'I moved from Pune without visiting even once. The dated 360 scenes matched the flat to the last switchboard.', 'Ananya D.', 'Rented a 1 BHK in JP Nagar', 'https://randomuser.me/api/portraits/women/19.jpg', 4),
  (11, 'B', 'The listing went hidden when I forgot to re-confirm for 14 days. Annoying for me, great for tenants — I get why.', 'Vikram S.', 'Owner, Sarjapur Road', 'https://randomuser.me/api/portraits/men/56.jpg', 4),
  (12, 'B', 'Saved a search for 3 BHKs near a good school and got an alert the morning one went live. We were the first visit.', 'Sneha & Karthik', 'Bought a 3 BHK in Yelahanka', 'https://randomuser.me/api/portraits/women/75.jpg', 5),
  (13, 'B', 'As a woman moving alone, seeing verified owners and real neighbourhood data at night mattered more than anything.', 'Ishita B.', 'Rented a 1 BHK in Frazer Town', 'https://randomuser.me/api/portraits/women/79.jpg', 5),
  (14, 'B', 'The co-living room had the exact bed, desk and window from the tour. Even the Wi-Fi speed was listed and true.', 'Rahul T.', 'Co-living in Electronic City', 'https://randomuser.me/api/portraits/men/86.jpg', 5),
  (15, 'B', 'Our AI-tagged photos and floor plan were ready before the field team even arrived. Listing took twenty minutes.', 'Farah A.', 'Owner, Banashankari', 'https://randomuser.me/api/portraits/women/63.jpg', 5)
) as v(sort, row_name, quote, name, role, photo_url, rating)
where not exists (select 1 from testimonials);
