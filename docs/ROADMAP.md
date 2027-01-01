# Roadmap

Current: **Phase 1, in progress** (tenancy schema applied to staging).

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
