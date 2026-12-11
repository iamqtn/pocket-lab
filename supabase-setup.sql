-- Pocket Lab / Supabase setup
-- Run the whole script in Supabase > SQL Editor.
-- First create your own account in Authentication > Users, then copy its UUID
-- and replace YOUR_AUTH_USER_UUID below before running the INSERT statement.

create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_pocketlab_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  genre text default '',
  platform text default 'Nintendo DS / DSi',
  status text not null default 'available' check (status in ('available','soon')),
  version text default '',
  year integer,
  description text default '',
  long_description text default '',
  cover_url text not null,
  screenshot_urls text[] not null default '{}',
  download_url text default '',
  controls text default '',
  credits text default 'Pocket Lab',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.games enable row level security;

drop policy if exists "Public can read published games" on public.games;
create policy "Public can read published games" on public.games
for select using (published = true or public.is_pocketlab_admin());

drop policy if exists "Admins can insert games" on public.games;
create policy "Admins can insert games" on public.games
for insert to authenticated with check (public.is_pocketlab_admin());

drop policy if exists "Admins can update games" on public.games;
create policy "Admins can update games" on public.games
for update to authenticated using (public.is_pocketlab_admin()) with check (public.is_pocketlab_admin());

drop policy if exists "Admins can delete games" on public.games;
create policy "Admins can delete games" on public.games
for delete to authenticated using (public.is_pocketlab_admin());

-- Create a PUBLIC bucket for game images and downloadable homebrew files.
insert into storage.buckets (id, name, public, file_size_limit)
values ('game-assets', 'game-assets', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "Public can view game assets" on storage.objects;
create policy "Public can view game assets" on storage.objects
for select using (bucket_id = 'game-assets');

drop policy if exists "Admins can upload game assets" on storage.objects;
create policy "Admins can upload game assets" on storage.objects
for insert to authenticated with check (bucket_id = 'game-assets' and public.is_pocketlab_admin());

drop policy if exists "Admins can update game assets" on storage.objects;
create policy "Admins can update game assets" on storage.objects
for update to authenticated using (bucket_id = 'game-assets' and public.is_pocketlab_admin())
with check (bucket_id = 'game-assets' and public.is_pocketlab_admin());

drop policy if exists "Admins can delete game assets" on storage.objects;
create policy "Admins can delete game assets" on storage.objects
for delete to authenticated using (bucket_id = 'game-assets' and public.is_pocketlab_admin());

-- Après avoir créé ton compte Auth, remplace l'UUID et exécute cette ligne :
-- insert into public.admins (user_id) values ('YOUR_AUTH_USER_UUID');
