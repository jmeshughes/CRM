# Architecture

## Stack
Your list, plus: React Router, Tailwind v4, TanStack Table, dnd-kit (board), Recharts, date-fns, Sentry (EU region), Cloudflare Turnstile, pnpm, ESLint, Prettier, GitHub Actions, pgTAP. Pin exact versions at setup.
A single-page app is right here: it sits behind a login and needs no server rendering. A marketing site can be separate later.

## System
```mermaid
flowchart LR
  B[Browser SPA / PWA] -->|user JWT| API[Supabase Data API and RPC]
  B --> AUTH[Supabase Auth]
  B --> ST[Private Storage]
  B --> EF[Edge Functions]
  PUB[Public forms] --> EF
  API --> DB[(Postgres with RLS)]
  ST --> DB
  EF --> DB
  CRON[Supabase Cron] --> Q[jobs table] --> EF
  EF --> EXT[Resend, later Stripe, Google, Microsoft]
```
- Plain reads and writes go through the Data API under RLS.
- Multi-step actions (assign, move stage, convert, accept invite) are Postgres functions, so they are one transaction.
- Anything needing a secret or serving anonymous users is an Edge Function.
- Background work uses a `jobs` table: claim with `FOR UPDATE SKIP LOCKED`, unique idempotency key, retry limit, failed state.
- Region: London (eu-west-2). Check where each subprocessor processes data.
- PWA: installable only. No offline caching of customer data.

## Folder structure
```
src/
  app/            router, providers, layout
  features/<name>/  components, hooks, api, schemas, tests
  components/ui/  shadcn
  components/shared/
  lib/            supabase, permissions, formatting, errors
  types/database.ts  (generated)
supabase/
  migrations/  functions/  functions/_shared/  tests/  seed.sql
e2e/   docs/   .github/workflows/
```
Features import from `lib` and `components`, not from each other's internals.

## UI direction
- Quiet and dense, closer to Linear and Attio than to a metrics dashboard.
- Warm-neutral greys, one accent set by a CSS variable, status shown with colour **and** text.
- Inter; 14px body, 13px tables, 20px page titles.
- 1px borders, 6px radius, shadows only on overlays.
- Table rows open a side panel, with a full detail page one click further.
- Ctrl/Cmd+K search and quick create; collapsible sidebar; bottom bar on phones.
- On phones the board becomes a stage-filtered list with a "Move to" menu.
- WCAG 2.2 AA target; every drag action has a keyboard or menu alternative.
- Product name, logo and accent come from configuration.
