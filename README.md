# CRM platform (working title)
Multi-tenant CRM and client management. **Status: Phase 1 in progress.**

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local`; add the staging project URL and publishable key (Supabase dashboard, API settings).
3. `npm run dev`, then open http://localhost:5173

## Supabase dashboard settings (Authentication)
- Site URL `http://localhost:5173`; add redirect URL `http://localhost:5173/**`.
- Keep "Confirm email" on; minimum password length 12.
- The built-in email sender is for testing only and heavily limited. Add Resend SMTP before inviting real users.

## Deploy to Hostinger
Set the three `VITE_` values, `npm run build`, upload the contents of `dist/` (including `.htaccess`) to the site root.

See `docs/` for the plan and design. Checks: `npm run build`, `npm test`.
