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

| # | Decision | Reason |
|---|---|---|
| D14 | Leaderboard shows top three and your own place; resets Monday; lead results only, no task points or deal value | Motivating, harder to game, nobody shown as last |
| D15 | Public forms use two database functions callable without an account; no table access | Smallest public surface |
| D16 | General link leads belong to whoever made the link and always create a new contact | Clear attribution; a visitor can never reveal an existing client |
| D17 | Sales employees may create forms (`forms.manage`) | Owner asked for staff-created forms |
| D18 | Gong, combo, power hour, badges, challenges, head-to-head, reactions, money target and levels approved by the owner | Make daily use something people want to come back to |
| D20 | A playbook stops when someone is spoken to; otherwise it sets the next follow-up | Never chase a person who has replied |
| D21 | Merged leads are archived, not deleted; their files stay put and show on the kept lead | Nothing is lost |
| D22 | Quotes and bookings use public database functions only, with no table access | Same pattern as forms |
| D23 | Email and calendar sync not built; needs Google or Microsoft app registration | Owner to decide |
| D24 | Reminders show only while Filead is open | No extra service or cost |
| D19 | Power hour best score and mute are kept on the device, not the database | Personal, low value, no new data to protect |

## D25: One Tools page, and quotes hidden
The owner did not notice or understand the top tabs, so secondary pages moved to a Tools page with plain descriptions. Email templates are suggested by where the lead is. Quotes and the price list are hidden behind `QUOTES` in `src/config/features.ts` until wanted; tables, functions and existing public quote links are unchanged.
