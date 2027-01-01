# Changelog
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
