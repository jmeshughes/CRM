# Phase 0 review (start here)

Status: **awaiting your approval**. No application code has been written.

## 1. Assessment of the vision
The problem is real and your two first users give honest feedback from day one. The risk is breadth: the spec describes a CRM, a form builder, a document system, a mailbox client, an automation engine and a payments platform. "Cheaper HubSpot" is also a crowded position (Pipedrive, Zoho, Capsule, HubSpot's free tier).

A sharper position to test: **a CRM for UK service businesses that takes an enquiry through to signed, paid client**. Sell the joined-up journey, not the feature count.

## 2. Challenges and simplifications (recommended)
| Spec says | Recommendation | Why |
|---|---|---|
| Leads and opportunities | One `opportunities` table, labelled "Leads" in the UI | No copying or "conversion" step |
| Convert lead to client | Client record points at the existing contact or company | No duplicated data |
| Custom field values table | Definitions table plus a validated `jsonb` column | Simpler queries and RLS |
| Custom roles, later | Permission tables now, five fixed roles, no editor | Flexible without the UI cost |
| Gmail and Outlook sync | First a per-organisation BCC address that files emails on the timeline | Avoids mailbox scopes, token storage and Google's assessment |
| Visual automation builder | Three or four configurable recipes first | Covers most real needs |
| Form builder | Field list with up/down ordering, no drag canvas | Far less to build and test |
| Platform admin area | Supabase dashboard and audited scripts until Phase 6 | No privileged UI to secure yet |
| Dashboard filters by everything | Date, owner and pipeline first | Add when asked for |

## 3. Missing requirements
- Migration: where the sales team's current leads live, and in what format.
- Quotes and invoices. Tradespeople will expect them, or a Xero/QuickBooks link.
- Opportunity line items or services (needed for useful revenue reporting).
- Definition of "revenue": won value and money received are different figures.
- Organisation deletion, ownership transfer and last-owner protection.
- A data protection complaints route and a personal data breach procedure.
- Who supports users when something breaks, and expected response time.

## 4. MVP
**Release 1 (sales team, Phases 1 and 2):** sign-in with MFA, organisations and invitations, five roles, one or more pipelines, leads (table and board), contacts, companies, assignment history, manual call/email/meeting logging, notes, tasks and My Work, timeline, CSV import/export with duplicate warnings, basic dashboard.

**Release 2 (your business, Phase 3):** clients, public enquiry and referral forms, referral tracking, private documents, contract status and manual signed uploads, onboarding checklists, external payment links.

**Not in either:** mailbox sync, automation builder, Stripe, client portal, e-signature, AI, projects, custom dashboards.

If the sales team is urgent, add email task reminders to Release 1 and nothing else.

## 5. Estimated monthly costs (USD, excluding VAT, usage-dependent)
These are planning estimates, not quotes.

| Stage | Database and backend | Email | Hosting, monitoring, backups | Total |
|---|---|---|---|---|
| Pilot: 2 organisations, ~15 users | $35 (Pro plus staging) | $0 to 20 | $0 to 10 | **$35 to 65** |
| 50 organisations | $50 to 95 | $20 | $100 to 140 (includes PITR) | **$170 to 255** |
| 500 organisations | $150 to 220 | $35 to 90 | $130 to 220 | **$315 to 530** |
| 2,000 organisations | $300 to 700 | $90 to 350 | $200 to 450 | **$590 to 1,500** |

- Supabase Pro is $25 with $10 compute credit; each extra project is about $10+; 7-day point-in-time recovery (PITR) is about $100.
- Resend Pro is $20 for 50,000 emails or $35 for 100,000.
- Hosting assumes a free static tier or your existing Hostinger plan. Vercel needs Pro ($20 per deploying seat) for commercial use.
- Gmail mailbox reading needs an annual CASA assessment; one lab's list prices were about $675 to $5,400. Send-only does not need it.
- Also budget, from memory and to be checked: domain (~£15 a year), ICO fee (from ~£52 a year), Stripe fees (roughly 1.5% + 20p on standard UK cards, plus a Billing percentage), Sentry if the free tier is outgrown, legal drafting (terms, privacy notice, DPA).

## 6. Main risks
| Risk | Type | Mitigation |
|---|---|---|
| An employer IP or side-project clause could affect ownership (you confirm you own the code, built in spare time) | Commercial/legal | Check any such clause; get a short written confirmation |
| Cross-tenant data leak | Security | RLS, composite keys, two-organisation tests in CI |
| You become a processor of the sales business's customer data | Legal | Written agreement and DPA before real data |
| Scope stops anything shipping | Delivery | Release 1 is frozen once approved |
| Team does not adopt it | Product | Fast lead entry, CSV import, pilot with two salespeople |
| One person supports a live system | Operational | Monitoring, restore drills, documented runbook |
| XSS steals a browser session | Security | Strict CSP, no raw HTML, dependency scanning |
| Public forms abused | Security | Turnstile, rate limits, size limits |
| Lost data or files | Technical | Database backups **and** separate Storage copies |
| £9 tier costs more in support than it earns | Commercial | Launch with Team and Business; add Solo later |

## 7. Decisions I need from you
1. Ownership: **answered** (you own it; built in spare time). Will your boss's business use it as a free pilot or a paying customer?
2. When does the sales team need it, and how many hours a week can you give it?
3. How many salespeople and managers, and may salespeople see each other's leads by default?
4. Where are the current leads, and roughly how many a month?
5. Which email system do both businesses use (Google or Microsoft)?
6. Hosting: Cloudflare (my recommendation), Hostinger or Vercel?
7. OK to pay for Supabase Pro plus a staging project before real data goes in? PITR at launch or at first paying customer?
8. Approve the simplifications in section 2?

Approval of 6, 7 and 8 is enough to start Phase 1; the rest can follow.
