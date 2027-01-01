# Project instructions
Status: Phase 2 in progress, plus the deck, follow-up, wins and lead documents work, the weekly leaderboard, client forms, the gong, badges, challenges and other team extras, and the CRM tools (contact editing, templates, lost reasons, own stages, playbooks, reminders, quotes, booking link) the owner approved on 1 January 2027 (Phase 1 items outstanding, see ROADMAP). Do not start other Phase 3 work without approval.

## Read first
docs/ROADMAP.md, ARCHITECTURE.md, SECURITY.md, PERMISSIONS.md, DATABASE.md, DECISIONS.md.

## Rules
- React, strict TypeScript, Vite, Tailwind, shadcn/ui, Supabase. Ask before changing architecture.
- British English; GBP default; no hardcoded branding, plans or IDs.
- Every tenant table: organisation_id, RLS, composite foreign keys, isolation tests, in the same change.
- Never expose secret keys; never ask for production secrets in chat; synthetic data only.
- Schema changes only through migrations. No destructive operations without approval.
- No placeholder features. Do not call anything done until tested.
- Stay in the current phase. Small commits. Update docs and CHANGELOG.
