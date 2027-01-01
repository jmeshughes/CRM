# Roadmap

Current: **Phase 2, first release built** (approved 1 January 2027). Not yet tested by real users.

Also built, approved by the owner on 1 January 2027: swipe deck, follow-up method and cooling deals, streak, daily goal, bests, team wins, Friday recap, and private documents on each lead (brought forward from Phase 3).
Added the same day: weekly team leaderboard and client forms (brought forward from Phase 3). Next: put it online (production project, Hostinger, privacy notice).
Forms still to do: sending from inside Filead. (needs Resend), CAPTCHA, deleting replies on request, file uploads.
Still to do there: adjustable daily goal, document versions, malware scanning, a team wins feed older than 30 days.

CSV import built 1 January 2027 (adds one lead at a time, skips ones already there).
Phase 2 still to do: duplicate warnings when adding by hand, pipeline and stage editing, editing contact details, archive and bulk actions, filters and saved views, tags and custom fields, companies page, paging past 1,000 leads.
Phase 1 still to do: shadcn/ui, profile and organisation settings, pgTAP suite, Playwright tests, CI, linting.

| Phase | Scope | Exit test |
|---|---|---|
| 1 Foundation | Repo, CI, environments, auth, MFA, organisations, invitations, roles, layout, settings | Two-organisation isolation suite passes |
| 2 Sales CRM | Release 1 in PHASE_0_REVIEW.md | Two salespeople work real leads for a week |
| 3 Clients | Release 2 | Your business runs one enquiry to payment link |
| 4 Communications | Resend, templates, reminders, BCC capture, then mailbox sync | Replies reach the right record |
| 5 Automation | Recipes, round robin, run history, then builder | No duplicate sends under retry |
| 6 Commercial | Stripe Billing, entitlements, platform admin, Connect | Test-clock billing scenarios pass |
| 7 Advanced | Portal, e-signature, quotes, AI | Per feature |
| 8 Readiness | Security review, load, accessibility, restore drill, legal | Signed-off checklist |

Security, restore testing and legal basics also apply **before the first real data**, not only in Phase 8. An external penetration test is advised before selling.

Phase 1 order: project and CI → schema and RLS with tests → auth and MFA → organisations and invitations → app shell.
