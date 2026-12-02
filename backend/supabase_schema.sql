-- ============================================================================
-- FERONIA Wildlife Facility Management — Supabase Schema
-- Run this entire script in your Supabase Dashboard > SQL Editor
-- ============================================================================

-- 1. Enclosures Table
create table if not exists public.enclosures (
  id text primary key,                           -- e.g. MF-BD-001
  name text not null,
  type text not null,                            -- e.g. Terrarium, Aviary, Open Habitat
  facility text not null,                        -- e.g. Main Facility
  species text not null,                         -- e.g. Bearded Dragon
  capacity integer not null default 1 check (capacity > 0),
  temperature text not null default '',          -- e.g. 32°C
  humidity text not null default '',             -- e.g. 35%
  status text not null default 'Available',      -- Available, Occupied, Under Maintenance, Full
  created_at timestamptz not null default now()
);

-- 2. Animals Table
create table if not exists public.animals (
  id text primary key,                           -- e.g. BD-001
  name text not null,
  species text not null,                         -- e.g. Bearded Dragon
  species_type text not null,                    -- e.g. Reptile
  morph text not null default '',                -- e.g. Hypo Zero
  gender text not null default 'Male',           -- Male, Female, Unknown
  weight text not null default '',               -- e.g. 420 g
  height text not null default '',               -- e.g. 45 cm
  enclosure_id text references public.enclosures(id) on delete set null,
  status text not null default 'Needs Checkup',  -- Needs Checkup, Healthy, Injured, Under Observation, Under Treatment, Quarantine
  image_url text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Inventory Table
create table if not exists public.inventory (
  id text primary key,                           -- e.g. INV-001
  item_name text not null,
  category text not null,                        -- e.g. Feed & Nutrition, Veterinary Medicine
  quantity numeric not null default 0 check (quantity >= 0),
  unit text not null default 'pcs',              -- e.g. kg, bottles, pcs
  reorder_level numeric not null default 0 check (reorder_level >= 0),
  status text not null default 'Available',      -- Available, Low Stock, Out of Stock, Reserved
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Users Table (Keepers, Veterinarians, Admins)
create table if not exists public.users (
  user_id text primary key,                      -- e.g. KPR-001, VET-001
  first_name text not null,
  last_name text not null,
  email text not null unique,
  password text not null,                        -- hashed temporary or user-updated password
  role text not null check (role in ('Keeper', 'Veterinarian', 'Admin')),
  contact_number text not null default '',
  status text not null default 'Active',         -- Active, Inactive, Suspended
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Veterinary Checkup Approval Requests Table
create table if not exists public.checkup_requests (
  id text primary key,                           -- e.g. REQ-001
  veterinarian_id text not null references public.users(user_id) on delete cascade,
  veterinarian_name text not null,
  scheduled_date date not null,
  animal_ids jsonb not null default '[]'::jsonb,
  animals_summary jsonb not null default '[]'::jsonb,
  notes text not null default '',
  status text not null default 'Pending',        -- Pending, Approved, Completed, Declined
  created_at timestamptz not null default now()
);

-- 6. Grant table permissions & configure RLS policies
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.enclosures to anon, authenticated, service_role;
grant all on table public.animals to anon, authenticated, service_role;
grant all on table public.inventory to anon, authenticated, service_role;
grant all on table public.users to anon, authenticated, service_role;
grant all on table public.checkup_requests to anon, authenticated, service_role;

alter table public.enclosures enable row level security;
alter table public.animals enable row level security;
alter table public.inventory enable row level security;
alter table public.users enable row level security;
alter table public.checkup_requests enable row level security;

drop policy if exists "Allow all access to enclosures" on public.enclosures;
create policy "Allow all access to enclosures"
  on public.enclosures for all
  using (true)
  with check (true);

drop policy if exists "Allow all access to animals" on public.animals;
create policy "Allow all access to animals"
  on public.animals for all
  using (true)
  with check (true);

drop policy if exists "Allow all access to users" on public.users;
create policy "Allow all access to users"
  on public.users for all
  using (true)
  with check (true);

drop policy if exists "Allow all access to checkup_requests" on public.checkup_requests;
create policy "Allow all access to checkup_requests"
  on public.checkup_requests for all
  using (true)
  with check (true);


-- 4. Storage Bucket for Animal Photos
insert into storage.buckets (id, name, public)
values ('animal-photos', 'animal-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for animal-photos" on storage.objects;
create policy "Public read access for animal-photos"
  on storage.objects for select
  using (bucket_id = 'animal-photos');

drop policy if exists "Allow uploads to animal-photos" on storage.objects;
create policy "Allow uploads to animal-photos"
  on storage.objects for insert
  with check (bucket_id = 'animal-photos');
