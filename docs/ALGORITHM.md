# Fair personalised discovery
## Starting hypothesis
70% personalised, 20% initial exposure, 10% exploration. These are configurable starting weights, not guarantees. New tracks in the exposure pool should still match listener preferences. Example target: 200 unique qualified impressions per eligible release, subject to relevant audience capacity. Do not promise a deadline or count before capacity is measured.

## MVP approach
1. Collect optional genre/mood preferences at onboarding; use a diverse fallback for cold-start listeners.
2. Filter to public, approved tracks; exclude blocked artists, recently seen tracks and ineligible content.
3. Score relevance using genre/mood match and behavioural signals. Track preview duration, completion, saves, full-track opens, replays and follows. Treat quick skips as weak contextual evidence, not a judgement of talent.
4. Reserve exposure slots for under-target tracks with suitable relevance. Prioritise unmet allocation and waiting time; cap repeat artist appearances and use exploration to avoid filter bubbles.
5. Fill other slots with personalised or exploratory candidates; if a pool is empty, use a safe fallback and log the shortfall. Never bypass visibility filters.
6. Record qualified impressions idempotently (track + listener + allocation campaign). Define qualification during beta, e.g. actual audible playback for a minimum duration, not merely prefetch. Separate impressions from streams and unique listeners.
7. Update preferences from events; keep negative signals private by default. Do not permanently bury a track after a small sample.

## Guardrails and tests
No paid ranking; prevent spam via release limits and duplicate detection; avoid counting self-plays and suspicious traffic. Test cold start, sparse genres, repeated events, insufficient audience, blocked content and fairness across artists. Monitor allocation completion, time to first exposure, listener retention, saves and full-track conversion. Report aggregate metrics honestly; optional detailed analytics later.
