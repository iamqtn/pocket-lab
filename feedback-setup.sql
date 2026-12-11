-- Pocket Lab : avis communautaires partagés avec Supabase
-- À exécuter une seule fois dans Supabase > SQL Editor.

create table if not exists public.game_feedback (
  id uuid primary key default gen_random_uuid(),
  game_slug text not null,
  nickname text not null check (char_length(nickname) between 2 and 24),
  comment text not null check (char_length(comment) between 3 and 500),
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists game_feedback_game_created_idx
  on public.game_feedback (game_slug, created_at desc);

alter table public.game_feedback enable row level security;

-- Visiteurs : lire les avis et publier un avis.
-- Aucun droit de modification ou suppression depuis le navigateur.
grant select, insert on public.game_feedback to anon, authenticated;

drop policy if exists "Public can read feedback" on public.game_feedback;
create policy "Public can read feedback"
  on public.game_feedback for select
  to anon, authenticated
  using (true);

drop policy if exists "Visitors can submit feedback" on public.game_feedback;
create policy "Visitors can submit feedback"
  on public.game_feedback for insert
  to anon, authenticated
  with check (
    char_length(trim(nickname)) between 2 and 24
    and char_length(trim(comment)) between 3 and 500
    and rating between 1 and 5
    and char_length(trim(game_slug)) between 1 and 100
  );
