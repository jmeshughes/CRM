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
Matches the owner's existing app: white sidebar with section labels, top-bar switcher, bordered 12px cards, #F4F4F4 canvas, near-black, Geist, light and dark. Product name "Filead." (set in src/config/brand.ts). Logo to follow. shadcn/ui not yet added.
