# Decisions

Approved by the project owner, including the Phase 0 simplifications.

| # | Decision | Reason |
|---|---|---|
| D1 | Single database, shared tables, RLS | Scales to thousands of tenants cheaply |
| D2 | One opportunities table shown as "Leads" | Avoids duplication |
| D3 | Composite tenant foreign keys | Database blocks cross-tenant links |
| D4 | No role claims in JWT | Immediate revocation |
| D5 | Fixed roles over permission tables | Custom roles later without redesign |
| D6 | Jobs table plus Supabase Cron | No extra infrastructure |
| D7 | Static hosting on Hostinger (owner choice) | Existing host; needs SPA fallback and security headers |
| D8 | BCC capture before mailbox sync | Simpler, less sensitive |

Confirmed: the code is owned by the project author, a web developer building it in spare time.

Open questions: PHASE_0_REVIEW.md, section 7.

## Design direction (owner, 1 January 2027)
Replaces "B. Focus". A swipe deck with a game feel, chosen by the owner from mock-ups: navy background, white cards, lime for the main action, coral, amber and mint for how warm a deal is. Bricolage Grotesque. Light and dark. shadcn/ui not yet added.

## Engagement rules
| # | Decision | Reason |
|---|---|---|
| D9 | Points reward results only, one score per lead per day; skipping scores nothing | Discourages gaming |
| D10 | "Why now" and ordering use plain rules, not AI | Predictable and free |
| D11 | Team wins show colleague name and deal value, never the client | Shared motivation without widening access to leads |
| D12 | Lead history cannot be undone; Undo covers only "later" and tasks | Keeps history trustworthy |
| D13 | Daily goal is fixed at 5 for now | Setting to be added |
