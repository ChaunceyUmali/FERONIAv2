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
  status text not null default 'Optimal',        -- Optimal, Attention, Maintenance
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
  status text not null default 'Healthy',        -- Healthy, Injured, Under Observation, Under Treatment, Quarantine
  image_url text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Disable RLS for initial development (or add authenticated policies for production)
alter table public.enclosures enable row level security;
alter table public.animals enable row level security;

create policy "Allow all access to enclosures"
  on public.enclosures for all
  using (true)
  with check (true);

create policy "Allow all access to animals"
  on public.animals for all
  using (true)
  with check (true);

-- 4. Storage Bucket for Animal Photos
insert into storage.buckets (id, name, public)
values ('animal-photos', 'animal-photos', true)
on conflict (id) do nothing;

create policy "Public read access for animal-photos"
  on storage.objects for select
  using (bucket_id = 'animal-photos');

create policy "Allow uploads to animal-photos"
  on storage.objects for insert
  with check (bucket_id = 'animal-photos');
