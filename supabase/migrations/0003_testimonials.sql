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
