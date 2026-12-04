-- Swipe and Reveal prototype schema.
--
-- Privacy model: deny by default.
--   * Row Level Security is on for every table and there are NO policies,
--     so the app's public (anon) and signed-in (authenticated) roles can read nothing directly.
--   * Table and function privileges are revoked from anon and authenticated as a second lock.
--   * Listeners only reach data through the discover-feed and reveal Edge Functions,
--     which run on the server and return the minimum fields.
--   * Audio lives in a private storage bucket with no access policies; the
--     functions hand out short-lived signed links.

create type public.track_visibility as enum ('private', 'public');

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 80),
  -- Null for seeded test artists who have no account yet.
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  genre text not null check (char_length(genre) between 1 and 40),
  mood text not null check (char_length(mood) between 1 and 40),
  -- New tracks are private until someone explicitly publishes them.
  visibility public.track_visibility not null default 'private',
  -- Path of the full, metadata-stripped track inside the private 'audio' bucket.
  full_object_path text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tracks_artist_id_idx on public.tracks (artist_id);
create index tracks_visibility_idx on public.tracks (visibility);

-- The preview id is the only identifier a listener sees in Discover.
-- It is random and unrelated to the track id.
create table public.track_previews (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null unique references public.tracks (id) on delete cascade,
  object_path text not null unique,
  duration_seconds numeric(5, 2) not null check (duration_seconds > 0 and duration_seconds <= 60),
  created_at timestamptz not null default now()
);

alter table public.artists enable row level security;
alter table public.tracks enable row level security;
alter table public.track_previews enable row level security;

revoke all on table public.artists, public.tracks, public.track_previews from anon, authenticated;

create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tracks_set_updated_at
before update on public.tracks
for each row execute function public.set_updated_at();

-- Feed candidates: only public tracks, only anonymous fields.
-- Callable by the server (service_role) only.
create function public.discover_feed_rows(p_limit integer default 20)
returns table (preview_id uuid, preview_object_path text, genre text, mood text)
language sql
stable
set search_path = ''
as $$
  select p.id, p.object_path, t.genre, t.mood
  from public.track_previews p
  join public.tracks t on t.id = p.track_id
  where t.visibility = 'public'
  order by random()
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

-- Reveal: identity and full track, but only for public tracks.
create function public.reveal_track(p_preview_id uuid)
returns table (title text, artist_name text, genre text, mood text, full_object_path text)
language sql
stable
set search_path = ''
as $$
  select t.title, a.display_name, t.genre, t.mood, t.full_object_path
  from public.track_previews p
  join public.tracks t on t.id = p.track_id
  join public.artists a on a.id = t.artist_id
  where p.id = p_preview_id
    and t.visibility = 'public';
$$;

revoke all on function public.discover_feed_rows(integer) from public, anon, authenticated;
revoke all on function public.reveal_track(uuid) from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.discover_feed_rows(integer) to service_role;
grant execute on function public.reveal_track(uuid) to service_role;

-- Private audio bucket. No storage policies are created, so only the server can read or write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', false, 52428800, array['audio/mp4', 'audio/x-m4a', 'audio/aac']);
