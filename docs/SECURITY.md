# Security

## Tenant isolation
1. RLS enabled on every exposed table; CI fails if one is missing.
2. Access is derived from live membership rows, never from a client-sent organisation ID or from roles cached in a JWT, so removal takes effect on the next request.
3. Helper functions live in an unexposed `private` schema, are `security definer` with `set search_path = ''`.
4. Insert and update policies have `with check`; `organisation_id` is immutable.
5. Views use `security_invoker`. Functions are not executable by `anon` unless intended.
6. Composite foreign keys block cross-tenant relationships.
7. Edge Functions using the secret key bypass RLS, so each one must authorise the caller explicitly. Keep these few.

Example:
```sql
create policy opportunities_select on public.opportunities for select to authenticated
using (
  organisation_id in (select private.orgs_with('leads.view_all'))
  or (owner_id = (select auth.uid())
      and organisation_id in (select private.orgs_with('leads.view_own')))
);
```
`private.orgs_with` returns organisations where the caller is an active member, holds the permission and satisfies that organisation's MFA rule. Team scope is added in Phase 2.

## Files
- Private buckets; path `{organisation_id}/{document_id}/{version_id}`.
- Storage policies check the matching document record and its permissions.
- Signed URLs last about 60 seconds. Anyone holding one can use it until expiry.
- Size and type limits, content-signature checks, downloads as attachments. Malware scanning before public uploads go commercial.

## Application
Zod plus database constraints; strict CSP and security headers; no unsanitised HTML; CSV export escapes formula characters; publishable key only in the browser; secrets in Supabase or CI secret stores; dependency and secret scanning in CI.

## Audit
`audit_logs` is append-only: no insert, update or delete grants to users; written by triggers and server functions.

## UK GDPR and PECR
- Each customer business is normally the controller; the platform is its processor. For your own marketing and billing data you are a controller.
- Needed before real data: DPA, privacy notice, subprocessor list, retention schedule, subject request and breach procedures, complaints route (a duty since 19 June 2026 under the Data (Use and Access) Act).
- Record lawful basis per purpose; consent is one option. Marketing email needs PECR checks and suppression.
- Proposed retention after cancellation: 30 days read-only with export, then deletion at 90 days; backups age out afterwards. To be confirmed.
- None of this is legal advice or a claim of compliance.

## As built: lead documents and team wins
- Bucket `documents` is private; path `{organisation_id}/{lead_id}/{file}` (versions not built yet, so this differs from the plan above). Storage policies follow the lead's own read and edit rules.
- 10 MB and an allowed list of types, enforced by the bucket. Downloads as attachments through 60-second signed links. No content-signature or malware checks yet.
- `team_wins` is a security definer function: members see colleague name, deal value and date for won or advanced deals in the last 30 days, never the lead or client.

## As built: public client forms
- `get_form` and `submit_form` are the only things callable without an account. Tokens are long and random; personal links work once; links can be revoked and forms switched off.
- Server-side validation of every field, consent required and stored with each reply, hidden bot trap, limits of 20 replies per link per hour and 200 per business per day.
- Not yet: CAPTCHA, per-visitor limits, retention and deletion of replies, privacy notice (needed before real client data). A deliberate flood could use up a business's daily limit.

## Public pages
Without an account a visitor can only call `get_form`, `submit_form`, `get_quote`, `respond_quote`, `get_booking` and `book_slot`. Each needs a long random token. Submissions have consent boxes (forms, bookings) and daily limits. Before going live: add bot protection in front of forms and bookings.
