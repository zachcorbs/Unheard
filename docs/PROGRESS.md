# Project progress
Status: steps 1 and 2 done and verified (app on Zach's iPhone; backend on the hosted dev project, 29 tests passed). Step 3 (feed and Reveal in the app) built; waiting for Zach's phone checks.

## Decisions confirmed (2026-12-04)
- Founder: some Python experience, about 20 hours/week, budget £0 for now (free tiers only), has an iPhone, develops on Windows.
- Stack: Expo (React Native + TypeScript) app, Supabase free tier backend, Python for scripts, tests and later the algorithm.
- First prototype: "Swipe and Reveal" (anonymous preview feed, one preview at a time, Reveal shows full track and artist, private track unreachable). Uploads, Backstage and fair exposure come later.

## Decisions to confirm
- Name and brand clearance
- Artist verification, age policy and moderation process
- Rights/licensing approach and launch territory
- Preview length, qualified impression definition, allocation target
- Feedback defaults and public identity options

## Log
### 2026-12-04: Step 1, app skeleton
- Changes: created `mobile/` from the Expo SDK 58 blank TypeScript template. Placeholder screen, app name "Unheard" (working name), iPhone only, dark style. `.env` ignored, `.env.example` added. Removed the template's LICENSE file (licence choice is Zach's).
- Tests actually run (in the cloud container): `npm run typecheck` passed. `npx expo export --platform ios` produced a bundle with no errors. `npx expo-doctor`: 18/20 checks passed; the 2 failures were network checks that could not reach Expo's servers from the container, not project errors. `npm audit` reports 3 moderate issues in the fresh template's dependencies; left for now, not force-fixed.
- Not yet done: running on a real iPhone with Expo Go. If Expo Go says the project's SDK is incompatible, the App Store Expo Go may still be on SDK 57; switch with `npx expo install expo@^57.0.0 --fix`.
- Next action: Zach runs the app on his iPhone (steps in `mobile/README.md`), then step 2: Supabase project, schema, privacy rules and seed tracks.

### 2026-12-04: Step 1 confirmed on device
- Zach ran the app on his iPhone with Expo Go (SDK 58 accepted). On Windows he needed `npm.cmd`/`npx.cmd` (PowerShell execution policy) and the branch checkout before `cd mobile`; `mobile/README.md` now says so.

### 2026-12-04: Step 2, private backend
- Changes: `supabase/` project (CLI 3.5.0). Migration `20261204170000_swipe_and_reveal.sql`: `artists`, `tracks`, `track_previews`; RLS on with no policies; privileges revoked from `anon` and `authenticated`; server-only SQL functions `discover_feed_rows` and `reveal_track` (public tracks only); private `audio` bucket with no storage policies. Edge Functions `discover-feed` (signed-in users only; returns preview id, genre, mood, neutral colour and a 5-minute signed link) and `reveal` (public tracks only; returns title, artist and a 1-hour signed link; private and unknown ids both return 404). Python tools: `tools/audio.py` (FFmpeg: 30 s previews with fades, all tags, artwork and chapters stripped), `tools/seed_tracks.py` (random object names), `tools/tests/`. Setup guide: `docs/SETUP_BACKEND.md`.
- Tests actually run (cloud container, against a local Supabase stack started with the CLI): `pytest` 29 passed (5 audio-processing tests, 24 access tests). A deliberate regression (feed function returning private tracks) made `test_private_track_never_in_feed` fail, then passed again after reset. `deno check` on both functions passed.
- Test caveat: in the container the local Edge Runtime could not download npm packages through the network proxy, so the access tests called the same function code served by Deno directly instead of through the local API gateway. The platform JWT check was therefore not exercised; the functions' own sign-in check was. The tests will run end to end against the hosted dev project.
- Not yet done: hosted Supabase project (needs Zach's account), running the tests against it, connecting the app (step 3).
- Next action: Zach follows `docs/SETUP_BACKEND.md`; then step 3, Discover feed and Reveal in the app.

### 2026-12-04: Step 2 fix, hosted project permissions
- Issue: on Zach's hosted project, all 24 access tests errored with 403 when the seed step inserted into `artists`. New Supabase projects no longer grant table access to API roles automatically (Supabase changelog 45329), while the local stack still does, so local tests did not catch it.
- Fix: migration `20261204180000_grant_server_access.sql` grants table access to `service_role` only. The seed script now removes uploaded audio if the row inserts fail, and a 403 explains how to apply migrations.
- Tests actually run (cloud container, local stack): reproduced the hosted behaviour by revoking `service_role` grants (5 passed, 24 errors), applied the new migration (29 passed), then a full `db reset` (29 passed).
- Known leftover: the failed runs on the hosted project may have left test audio files in the `audio` bucket (no database rows point to them). Harmless; can be deleted from the Storage page.

- Verified 2026-12-04: Zach applied both migrations and deployed both functions to the hosted dev project `unheard-dev`; `pytest` on his laptop: 29 passed. This also exercised the platform JWT check that the container could not.

### 2026-12-04: Step 3, Discover feed and Reveal in the app
- Changes (`mobile/`): email and password sign-in (Supabase Auth, session in AsyncStorage, token refresh only while the app is open); Discover, a full-screen vertical swipe feed with one shared `expo-audio` player, so only one preview plays at a time, with tap to pause/replay and a progress bar. The feed reloads if links are near expiry, and plays through the silent switch. Reveal is a modal that pauses the preview, calls `reveal`, and plays the full track with title and artist. `mobile/.env.example` holds the URL and publishable key; the app refuses to start if given a secret key. Added `expo-audio`, `@supabase/supabase-js`, `@react-native-async-storage/async-storage` via `expo install` (SDK 58 versions). `tools/seed_demo.py` adds 6 synthetic tracks (5 public, 1 private). `tools/tests/test_no_secret_in_app.py` fails if a secret key is in the app source, `mobile/.env`, or (with `MOBILE_BUNDLE_DIR`) a built bundle.
- Tests actually run (cloud container): `npm run typecheck` passed; `npx expo export --platform ios` built; `pytest` 30 passed against the local stack. The secret-key test failed as expected when a fake secret was added to the source, and when the real secret value was planted in a bundle. A Node script with the app's own Supabase library signed in, loaded the feed (5 items, anonymous fields only), revealed a track and got 404 for an unknown id.
- Not tested here: anything on a real iPhone (audio, swiping, interruptions, silent mode). Those are the phone checks in `mobile/README.md`.
- Known limits: sign-in tokens are stored unencrypted in AsyncStorage (fine for a prototype; move to secure storage before beta).

### 2026-12-04: Step 3 confirmed on device, then restyle and EQ graphic
- Zach confirmed on his iPhone that sign-in, the swipe feed (one preview at a time) and Reveal work.
- Zach's design decisions: colour base is black, then purple, then red, in that order of how much each is used. The genre tag stays but is small and out of the way.
- Follow-up decision (2026-12-04): the EQ uses one design and placement for every song (24 mirrored bars, centred); genre only affects the fallback tempo.
- Changes: new palette in `mobile/src/theme.ts` (black background, purple buttons/bars/glow, red only for EQ peaks, progress and the logo dot). The genre and mood are a small pill in the top-left corner. New `Equalizer` component on every Discover card and on Reveal. Its style depends on the genre (bar count, width, roundness, mirrored or bottom-up), and it moves with the audio. Live levels come from `expo-audio`'s sample listener: band energies via a small DFT in `src/lib/spectrum.ts`. If the phone provides no samples, it falls back to a beat pattern at the genre's typical tempo. The server's `colour` field is no longer used by the app.
- Tests actually run (cloud container): `npm run typecheck` passed; `expo export --platform ios` built; the secret-key test and audio tests passed (6). Node checks of `spectrum.ts`: a 1 kHz tone peaks in the 983 Hz band, silence gives 0, simulated levels stay in 0..1 and peak on the beat, and 28 bands take about 0.9 ms per update on the container.
- Not tested here: whether iOS delivers live samples for streamed previews in Expo Go (if not, the tempo fallback runs), and how it looks and performs on the phone.
