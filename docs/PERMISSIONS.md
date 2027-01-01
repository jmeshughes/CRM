# Authentication and permissions

## Authentication
- Supabase Auth: email and password, verification required, reset, TOTP MFA.
- Minimum 12 characters and leaked-password protection.
- MFA: mandatory for owners, administrators and platform staff (recommended default); organisations may require it for all. Enforced in RLS and functions by checking `aal2`.
- Recovery: encourage a second authenticator. To my knowledge Supabase has no built-in TOTP recovery codes (verify in Phase 1). Lost-device reset is a verified, audited server action.
- Invitations: own table, hashed single-use token, 7-day expiry, accepted only by the verified matching email.
- Deactivation: membership status is checked on every request; account-wide disable also revokes sessions.
- Organisation switching: organisation ID in the URL; query cache keys include it and clear on sign-out.

## Role matrix
| Capability | Owner | Admin | Sales manager | Sales employee | Read-only |
|---|---|---|---|---|---|
| View leads | all | all | team or all | own (org can allow all) | granted scope |
| Create and edit leads | yes | yes | team | own | no |
| Assign leads | yes | yes | team | no | no |
| Pipelines | yes | yes | yes | no | no |
| Reports | all | all | team | own | granted scope |
| Export data | yes | yes | no by default | no | no |
| Invite and manage users | yes | yes, not owners | no | no | no |
| Billing | yes | no | no | no | no |
| Security settings | yes | limited | no | no | no |

- Permissions are `resource.action` keys with own/team/all scope.
- Nobody can grant a role above their own; the last owner cannot be removed.
- Platform administrators are a separate table, get no tenant data through RLS, and need MFA. Support access is time-limited, owner-approved and audited (Phase 6).

## Added 1 January 2027
`forms.manage`: owner, administrator, sales manager, sales employee. Links for a lead need edit access to that lead. Replies are visible to whoever can see the lead. Leaderboard totals are visible to all staff.
`pipeline.manage` (owner, administrator, sales manager): stages and the price list. Templates and playbooks: all staff read; people edit their own, managers any. Editing or merging a lead needs edit access to it. Quotes follow the lead and cannot be changed once answered. Booking pages belong to one person.
Setting or removing a team challenge needs `leads.assign` (manager and above). All staff see challenge totals, react to and comment on wins, and can remove their own comment. Head-to-head needs edit access; either person can call it off. A money target is set by its owner and visible to those who can see all leads.
