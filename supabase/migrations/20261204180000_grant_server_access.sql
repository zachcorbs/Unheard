-- New Supabase projects no longer grant table access to API roles automatically
-- (https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically).
-- Only the server role (used by the Edge Functions and the seed script with the secret key) gets access.
-- anon and authenticated stay locked out, as in the first migration.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.artists, public.tracks, public.track_previews to service_role;
grant usage on type public.track_visibility to service_role;
