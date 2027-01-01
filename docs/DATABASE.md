# Database design (proposed)

```mermaid
erDiagram
  ORGANISATIONS ||--o{ MEMBERSHIPS : has
  PROFILES ||--o{ MEMBERSHIPS : holds
  ROLES ||--o{ MEMBERSHIPS : grants
  ROLES ||--o{ ROLE_PERMISSIONS : includes
  ORGANISATIONS ||--o{ INVITATIONS : sends
  ORGANISATIONS ||--o{ TEAMS : has
  TEAMS ||--o{ TEAM_MEMBERS : contains
  ORGANISATIONS ||--o{ COMPANIES : owns
  ORGANISATIONS ||--o{ CONTACTS : owns
  COMPANIES ||--o{ CONTACTS : employs
  CONTACTS ||--o{ OPPORTUNITIES : enquires
  COMPANIES ||--o{ OPPORTUNITIES : concerns
  PIPELINES ||--o{ PIPELINE_STAGES : contains
  PIPELINE_STAGES ||--o{ OPPORTUNITIES : holds
  OPPORTUNITIES ||--o{ ASSIGNMENT_HISTORY : records
  CONTACTS ||--o{ CLIENTS : becomes
  OPPORTUNITIES |o--o{ CLIENTS : originates
  OPPORTUNITIES ||--o{ ACTIVITIES : logs
  OPPORTUNITIES ||--o{ TASKS : requires
  OPPORTUNITIES ||--o{ NOTES : has
```

## By phase
- **1:** organisations (with settings), profiles, memberships, invitations, roles, permissions, role_permissions, audit_logs.
- **2:** teams, team_members, companies, contacts, pipelines, pipeline_stages, opportunities, assignment_history, activities, notes, tasks, tags and junctions, custom_field_definitions, saved_views, import_batches.
- **3:** clients, documents, document_versions, contracts, forms (field definitions as versioned jsonb), form_submissions, referral_partners, referrals, onboarding templates and steps, payment_links, consent_records.
- **4+:** email_templates, email_messages, connected_accounts, suppressions, notifications, jobs (earlier if reminders ship in Release 1), automations, runs, subscriptions, entitlements.

Projects and briefs wait: a brief is a form submission linked to a client.

## Rules
- UUID keys, `created_at`, `updated_at`, `archived_at` where useful.
- Every tenant table has `organisation_id not null` and `unique (organisation_id, id)`.
- Child tables use composite foreign keys:
  `foreign key (organisation_id, contact_id) references contacts (organisation_id, id)`.
- People are referenced through `memberships (organisation_id, user_id)`; memberships are deactivated, not deleted.
- For optional links use `on delete set null (column)` so `organisation_id` is never nulled.
- Tasks, notes and activities use explicit nullable columns (opportunity, contact, client) with a check constraint, not a polymorphic `type + id`.
- Money is `numeric(14,2)` plus a currency code. Timestamps are `timestamptz`.
- Lead reference numbers come from a per-organisation counter updated in the same transaction.
- Indexes lead with `organisation_id`; trigram indexes for search; keyset pagination for timelines.
- Migrations only; generate types in CI and fail on drift.

## Added 1 January 2027
`documents`, `cheers`; `opportunities.follow_up_method`, `last_contact_at`, `last_contact_type`; `activities.outcome`. Functions `log_outcome`, `team_wins`, `toggle_cheer`.
`forms`, `form_links`, `form_submissions`. Functions `leaderboard`, `get_form`, `submit_form`.

## Team extras
`cheers.emoji` (one of three reactions per person per win). Tables `win_comments`, `challenges`, `duels`, `targets`. Functions `toggle_cheer`, `add_comment`, `team_wins`, `challenge_progress`, `start_duel`, `duels_today`, `my_points`. Tests: `supabase/tests/team_fun.sql`.

## CRM tools
- Contacts and loss: `opportunities.lost_reason`, `merged_into`. Functions `update_contact`, `merge_leads`. Table `email_templates`.
- Stages and playbooks: `pipeline_stages.emoji`, `colour`; functions `save_stage`, `reorder_stages`, `delete_stage`. Tables `playbooks`, `lead_playbooks`; functions `start_playbook`, `stop_playbook`. A deferred trigger on `activities` moves a playbook on.
- Quotes and booking: `products`, `quotes` (totals worked out by trigger), `booking_pages`, `bookings`. Functions `get_quote`, `respond_quote`, `get_booking`, `book_slot`.
Tests: `contacts_templates_lost.sql`, `stages_playbooks.sql`, `quotes_booking.sql`.

## Follow-up time and meetings
`opportunities.next_follow_up_time` (optional) is cleared by trigger when there is no date. `follow_up_method` allows call, email or meeting. `log_outcome` takes `p_time`. Tests: `supabase/tests/meetings_and_times.sql`.

`email_templates.use_when` (new, no_reply, stage, any) and `stage_id` (composite key to the business's own stage, cleared if the stage is deleted) decide which template a lead is offered.
