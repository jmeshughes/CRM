# Testing

- **Vitest:** logic, schemas, components.
- **pgTAP:** RLS, functions, constraints.
- **API integration:** real JWTs against local Supabase, including Storage.
- **Playwright:** sign-up, MFA, invite, lead lifecycle, mobile viewport.

Fixtures: organisations A and B, every role, one user in both, synthetic data only.

Must fail: cross-tenant read, write, delete, file access and linking; changing `organisation_id`; self-promotion; removed member using an old token; `aal1` where `aal2` is required; anonymous table access.

A phase is done only when type check, lint, tests and migrations from an empty database pass and docs are updated.
