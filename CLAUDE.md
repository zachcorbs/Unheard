# Project instructions
Build an iOS-first music discovery platform for emerging artists. Working name: Unheard (not approved or cleared). The mission is to help artists overcome fear of judgement and find relevant listeners without paying for exposure.

## Read before implementing
- docs/VISION.md: mission and decision status
- docs/FEATURES.md: MVP and acceptance criteria
- docs/ALGORITHM.md: fair personalised discovery
- docs/ARCHITECTURE.md: proposed stack, security and data model
- docs/ROADMAP.md: ordered delivery and launch gates
- docs/BUSINESS.md: recruitment and monetisation
- docs/BRANDING.md: naming and tone

## Working rules
- Inspect the repository first; do not assume an existing implementation. Ask about coding experience, available time, budget and stack preferences before committing to architecture.
- Work one milestone at a time. Present a small plan, implement, run tests, report results and update docs/PROGRESS.md. Never claim tests passed unless executed.
- Keep secrets server-side; use environment variables and an example env file. Never commit credentials. Use migrations, typed interfaces, least privilege and deny-by-default access.
- Never expose private tracks or artist identities through anonymous preview API responses, filenames, artwork, metadata or analytics. Enforce access server-side, not just in UI.
- Preserve free fair exposure; no paid ranking. Do not publish private tracks automatically. No public negative feedback in Discover.
- Ask before destructive changes, paid services, deployment or legal commitments. Do not invent licensing clearance.
- Prefer simple maintainable code over premature ML or microservices. Explain setup commands to a beginner. Keep dependencies minimal and verify current official documentation.
- Treat suggested prices, quotas, timelines, stack and names as hypotheses, not founder-approved decisions.
