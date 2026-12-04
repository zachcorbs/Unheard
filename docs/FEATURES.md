# MVP specification
## Accounts and uploads
Artist and listener roles; artist eligibility method to be decided. Artists upload original authorised audio, select a preview (suggested 30 seconds), add genre/mood and artwork, and explicitly choose visibility. Validate file size/type and processing state. Allow deletion and reporting.

## Visibility lifecycle
Private (owner only) -> trusted circle (optional later) -> Backstage (eligible artists only) -> public release with anonymous Discover preview. Steps are optional; no automatic publication. Public identity is available on full-track pages. Anonymous discovery is contextual, not global secrecy. Decide whether public discovery with identity visible is optional later.

## Backstage
Artist-only feed, optional anonymous demos, structured feedback (what worked / what could improve), feedback preferences and moderation. No access for ordinary listeners. Artists can disable feedback. Keep private audio behind authorised endpoints.

## Discover
Vertical swipe feed, one active preview at a time, no public comments or dislikes, no visible popularity metrics. Anonymous artwork or neutral visual; no name or identifying metadata. Reveal & listen opens full track and artist profile; allow saves and follows. Provide accessible playback controls and handle interruptions, buffering and poor connectivity. Only public, approved tracks qualify.

## Acceptance tests
- Listener cannot fetch private or Backstage tracks even with a guessed ID.
- Anonymous preview response and audio metadata contain no artist identity; artwork and filenames do not leak it.
- Swiping stops previous audio; only one preview plays; full-track reveal works.
- Drafts cannot enter public feed; unpublishing removes eligibility and invalidates access as far as practical.
- Reporting/blocking and moderation work; deleted accounts and tracks are handled.
- Fair allocation is recorded once per eligible unique listener; retries do not inflate counts.

## Later, not MVP
Direct messages, advanced ML/audio embeddings, offline downloads, marketplace, artist payments, subscriptions, celebrity integrations, Android expansion, advanced studio tools.
