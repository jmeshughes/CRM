# Deployment (plan; verify commands in Phase 1)

| Environment | Frontend | Backend |
|---|---|---|
| Development | Vite dev server | Local Supabase CLI (Docker) |
| Staging | Preview domain | Separate Supabase project |
| Production | Your domain | Supabase Pro, London |

Local setup once the project exists: `pnpm install`, `supabase start`, copy `.env.example` to `.env.local`, `supabase db reset`, `pnpm dev`.

Release: pull request → CI → merge → migrations and functions to staging → smoke test → manual approval → production. Migrations are forward-only and backward compatible; take a backup before risky ones.

Hosting: any static host serving `dist/` with a fallback to `index.html`.

Backups: Supabase daily (7 days on Pro), plus a scheduled encrypted off-site dump and a separate copy of Storage files. Rehearse restores quarterly.
