# Proposed technical architecture
Confirm stack before building. Suggested: React Native + Expo + TypeScript, Supabase Auth/Postgres/RLS, private object storage (Supabase Storage or Cloudflare R2), server-side FFmpeg worker for audio processing, optional PostHog with privacy controls. Start with one storage provider. Verify current Expo audio APIs and device support. Use managed services and a simple backend.

## Candidate entities
profiles, artist_roles, tracks, track_assets, visibility_grants, feedback_preferences, feedback, follows, saves, blocks, reports, moderation_actions, listener_preferences, playback_events, exposure_campaigns, exposure_impressions. Use foreign keys, timestamps, unique constraints and migrations. Keep internal artist identifiers out of anonymous client payloads.

## Audio flow
Authenticated upload -> private staging -> validation and processing -> stripped-metadata preview and playback asset -> moderation/rights checks -> explicit publish. Issue short-lived authorised playback URLs; use opaque asset identifiers. Never rely on obscurity or client-side filtering. Avoid exposing original uploads by default. Plan for range requests, caching, expiry, retries, cleanup and cost monitoring.

## Security and operations
RLS and API tests for owner, artist, listener and moderator roles. Server-side role checks, rate limits, upload quotas, abuse monitoring, audit logs, backups and restore tests. Separate development and production. Avoid sensitive analytics and never include secrets in client bundles. Design account deletion, takedowns and retention policies. Threat model identity leaks and private audio access. No DRM or perfect anonymity promises.
