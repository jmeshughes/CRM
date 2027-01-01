# Changelog
## 1 January 2027 (forms page)
- Forms redesigned: colourful cards with reply counts and an on/off switch, latest replies linking to the lead, ready-made starting points, and a builder with a live preview of what the client sees.
## 1 January 2027 (simpler layout)
- The top tabs are gone. Pipeline has its own sidebar button and everything else is under Tools, with a line on what each does.
- "Quick shots" is now Email templates. Each lead is offered the one that fits: new, no answer, or a chosen stage.
- "Playbooks" are now follow-up plans and the "graveyard" is now Lost deals.
- Quotes and the price list are hidden (switch in `src/config/features.ts`). Nothing was deleted.
## 1 January 2027 (Phase 1)
- Created Supabase project `crm-staging` (London).
- Migration `foundation_tenancy`: organisations, profiles, memberships, invitations, roles, permissions, audit log, RLS.
- 19 isolation and permission checks passed on staging (run directly; not yet saved as a pgTAP suite).
## 1 January 2027
- Phase 0 planning documents drafted. No application code.
- React app: sign-up, sign-in, password reset, authenticator MFA, workspace creation and switching, team roles and deactivation, invitation links.
- Type check, build and 4 unit tests pass; signed-out pages checked at phone width. Signed-in flows not yet tested end to end.

### Phase 1 outstanding
shadcn/ui and React Hook Form; profile and organisation settings screens; sidebar layout; pgTAP suite; Playwright tests; CI; linting.
- Redesigned all screens: Apple-inspired styling, Geist, sidebar layout.
- Reworked layout to the owner's reference; named Filead.; added overview page, open invitations and dark mode.
- Phase 2 first release: leads (table and board), lead detail with activity and follow-ups, tasks, contacts, CSV export, sales overview. Migration `sales_crm`; 19 access checks passed on staging (run directly).
- Redesigned to the chosen "Focus" direction: Today queue, split-view leads, separate Pipeline and Reports, Ctrl+K search.
- Swipe deck redesign on desktop and phone: "why now", call or email by preference, outcomes saved from the card, new pipeline warmth bars.
- Migration `follow_up_and_engagement`: follow-up method, last contact, contact outcomes, team cheers. Streak, daily goal, points, team wins, bests and Friday recap.
- Migration `documents`: private files on each lead (10 MB, listed types) with storage access rules.
- 19 isolation checks for the new tables, functions and storage passed on staging (`supabase/tests/`).
- Added the Overview page as the first screen; Today moved to its own page.
- Fixed a blank page on Windows: two files differed only by capital letters. A test now guards against it.
- Weekly team leaderboard: points for results, team goal, badges; hidden for one-person businesses.
- Client forms: builder, general and per-lead links, public page without an account, replies on the lead. Migrations `leaderboard` and `forms`; isolation checks in `supabase/tests/forms_and_leaderboard.sql` passed on staging with no failures.
- Sidebar cut to five items (Overview, Today, Leads, Forms, Team) with related pages as tabs; Members moved behind the settings cog.
- Everything 10% smaller on tablet and desktop; phones unchanged.
- CSV import on the Leads page, with a preview, skipped-row reasons and a sample file.
- After a call or email, a pop-up records the outcome, notes, follow-up date and next method, from Today or the lead page. Finishing a lead task offers a note.
- Lead history is a colour-coded timeline with an icon for each kind of entry.
- Leads list grouped into Needs you, New, On track and Won and lost, with initials, status and group totals.
- Overview redesigned: greeting with today's goal and streak, likely value, coloured pipeline, your week, leaderboard and who to chase.
- Calendar on the Overview page, replacing the "Your week" chart (week and month) with colours by type, drag to reschedule, meetings as a follow-up method and optional times.
- A gong and full-screen celebration when a deal is won (can be muted), a combo counter, a one-hour power hour timer and six badges.
- Team challenges with a prize, head-to-head for the day, reactions and comments on wins, a monthly money target and levels. Migration `team_fun`; isolation checks in `supabase/tests/team_fun.sql` passed on staging with no failures.
- Removed the "Just happened" list from Today; team wins stay on Overview and Team.
- Edit a lead's contact details, duplicate warnings with merge, Quick shots (email templates), lost reasons and the Graveyard. Migration `contacts_templates_lost`; isolation checks passed on staging with no failures.
- Your own pipeline stages (name, emoji, colour, order), playbooks that stop when a lead replies, and reminders before timed follow-ups. Migration `stages_playbooks`; isolation checks passed on staging with no failures.
- Price list, quotes a client can accept online (with an alert and gong when they do), and a personal booking link. Migration `quotes_booking`; isolation checks passed on staging with no failures.
