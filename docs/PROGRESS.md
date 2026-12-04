# Project progress
Status: step 1 of the "Swipe and Reveal" prototype (empty app skeleton) built; waiting for a run on Zach's iPhone.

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
