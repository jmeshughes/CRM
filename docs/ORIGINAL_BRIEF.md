Project: Multi-Tenant CRM & Client Management SaaS

Your role

Act as my senior full-stack developer, software architect, UI/UX designer and security engineer throughout this project.

We are building a commercially viable, scalable, multi-tenant SaaS CRM and client management platform for small and medium-sized businesses.

I want full ownership of the source code, database and infrastructure. The application must be independently deployable on my own domain without relying on any AI development platform.

Prioritise security, scalability, maintainability, usability and affordability.

1. Product vision

Build a modern, affordable and easy-to-use alternative to HubSpot that combines:

* Sales CRM
* Lead management
* Team management
* Client relationship management
* Referral management
* Document and contract management
* Client onboarding
* Email communication
* Workflow automation
* Payments
* Business reporting

The platform should manage the entire customer journey, from initial enquiry through to final payment and ongoing client relationships.

The target audience includes small sales teams, agencies, freelancers, consultants, tradespeople and service-based businesses.

There are two immediate real-world use cases:

Business A — Sales team

A business with multiple sales employees that currently has no centralised way of tracking leads. Management needs visibility over leads, employee activity, follow-ups, conversion rates and sales performance. The business expects increased lead volumes throughout 2027.

Business B — Service-based business

A business that needs to manage enquiries, referrals, client briefs, contracts, terms and conditions, client notes, documents, payments and ongoing customer relationships.

Both businesses should use the same application but have completely isolated workspaces.

The product should eventually be available commercially to other businesses through monthly subscriptions.

2. Technology stack

Use the following preferred technologies:

* React
* TypeScript with strict mode
* Vite
* Tailwind CSS
* shadcn/ui
* Lucide icons
* Supabase PostgreSQL
* Supabase Auth
* Supabase Storage
* Supabase Edge Functions
* Supabase Cron for scheduled jobs
* TanStack Query
* React Hook Form
* Zod validation
* Git and GitHub
* Vitest and Playwright for testing

Future integrations:

* Resend for transactional emails
* Gmail API
* Microsoft Graph API
* Stripe Billing
* Stripe Connect
* Electronic signature providers
* Calendar integrations
* AI services

You may recommend alternative technologies where there is a clear technical advantage, but explain the reasoning and obtain approval before making major architectural changes.

Supabase must be the primary backend.

Do not use PocketBase, Firebase, Hostinger’s integrated database or proprietary application-builder backends.

I already use Supabase for other projects and want to retain control of the database and infrastructure.

The frontend must be independently deployable to my own domain, potentially using Hostinger, Vercel or another suitable hosting provider.

3. Multi-tenant architecture

This must be a genuine multi-tenant SaaS application, not a single-business CRM.

Each business should have its own organisation workspace.

An organisation must have its own:

* Users
* Roles and permissions
* Leads
* Contacts
* Companies
* Clients
* Pipelines
* Tasks
* Documents
* Forms
* Email templates
* Automations
* Reports
* Branding
* Settings
* Subscription
* Integration credentials

Users should be able to belong to multiple organisations using a single login and switch between workspaces.

Every tenant-owned database record must have an organisation identifier or an equally secure, enforceable tenant relationship.

Implement robust Supabase Row Level Security policies.

Prevent cross-organisation access through direct database requests, API calls, storage requests and manipulated frontend requests.

Do not rely on frontend filtering for security.

Enforce tenant-safe foreign key relationships so records cannot reference resources belonging to another organisation.

Design the architecture to support thousands of businesses without requiring separate deployments or databases for each business.

4. Authentication and account security

Implement secure authentication using Supabase Auth.

Required functionality:

* Individual user registration
* Email and password login
* Email verification
* Password reset
* Secure logout
* Authenticator-app-based two-factor authentication
* MFA enrolment and verification
* Secure account recovery
* Session management
* Business account creation
* Employee invitations
* Invitation expiry
* Organisation switching
* User profile management
* Account deactivation
* Removal of employees from organisations

Allow businesses to require 2FA for their employees.

Enforce MFA requirements on protected backend operations where applicable, not only through the frontend interface.

Never expose service-role keys or private credentials in frontend code.

5. Roles and permissions

Support the following initial roles:

Platform administrator

The SaaS platform owner.

Can manage platform-level settings, subscriptions, organisation status, service health and support operations.

Platform administration must be separate from business administration.

Do not provide unrestricted access to customer data by default. Any exceptional support access must be explicitly authorised, limited and audited.

Business owner

Can manage their entire organisation, including:

* Employees
* Permissions
* Billing
* Business settings
* Leads and clients
* Reports
* Integrations
* Automations
* Data exports

Business administrator

Can manage most operational settings and users, subject to permissions.

Sales manager

Can:

* View team leads
* Assign and reassign leads
* Monitor employee activity
* View sales reports
* Manage pipelines
* Review overdue follow-ups
* Manage team tasks

Sales employee

Can:

* Manage assigned leads
* Create contacts
* Add notes
* Log communications
* Update lead stages
* Create tasks
* Upload authorised documents

Businesses should be able to configure whether sales employees can see all leads or only their assigned leads.

Read-only user

Can view authorised records without modifying them.

Design a flexible permission system that can support custom roles later.

All permissions must be enforced at database and backend level.

6. User interface and design

Create a premium, modern, professional SaaS interface inspired by:

* Attio
* Linear
* Notion
* Pipedrive
* Modern shadcn/ui dashboards

The application should feel like a polished commercial product, not a generic AI-generated dashboard.

Design principles:

* Clean, minimal interface
* Professional typography
* Neutral backgrounds
* Restrained accent colours
* Subtle borders and shadows
* Consistent spacing
* Compact but readable data tables
* Clear visual hierarchy
* Responsive layouts
* Accessible controls
* Light and dark mode
* Helpful empty states
* Loading skeletons
* Clear error messages
* Toast notifications
* Confirmation dialogs for destructive actions

Avoid:

* Excessive gradients
* Glassmorphism
* Oversized headings
* Excessive rounded cards
* Unnecessary animations
* Cluttered interfaces
* Generic AI-generated marketing copy
* Non-functional buttons

Use a collapsible left sidebar, top navigation, workspace switcher, global search, notification centre and quick-create menu.

The application must work well on desktop, tablet and mobile.

Consider Progressive Web App support so users can install it on their phones and computers.

Use British English throughout the interface.

Default currency should be GBP, with configurable currencies, time zones and date formats per organisation.

Do not permanently hardcode the product name or branding. These will be decided later.

7. Main navigation

Plan the application around the following modules:

Overview

* Dashboard
* My work
* Notifications

Sales

* Leads
* Sales pipelines
* Contacts
* Companies
* Referrals

Clients

* Clients
* Client onboarding
* Projects
* Documents
* Contracts
* Briefs

Communications

* Inbox
* Email templates
* Tasks
* Calendar

Business tools

* Forms
* Automations
* Payments
* Reports

Administration

* Team
* Roles and permissions
* Integrations
* Settings
* Billing

Navigation should respect user permissions and enabled modules.

Do not display large numbers of unfinished features in the initial release. Hide unimplemented modules or clearly identify them as unavailable.

8. Dashboard

Create a configurable dashboard using real organisation-specific data.

Include:

* Total leads
* New leads
* Active opportunities
* Pipeline value
* Won opportunities
* Lost opportunities
* Conversion rate
* Average deal value
* Average time to close
* Overdue follow-ups
* Upcoming tasks
* Recent activity
* Lead source breakdown
* Sales performance by employee
* Revenue reporting
* Unassigned leads
* Leads requiring attention

Allow filtering by:

* Date range
* Employee
* Team
* Pipeline
* Lead source
* Status

Business owners and managers should have a company-wide dashboard.

Employees should have a personal dashboard focused on their own work and permitted data.

Allow dashboard customisation in a later development phase.

9. Lead management

Create a comprehensive lead management module.

Each lead should support:

* Unique reference number
* First name
* Last name
* Company
* Email address
* Telephone number
* Website
* Address
* Lead source
* Referral source
* Assigned employee
* Assigned team
* Pipeline
* Pipeline stage
* Lead status
* Priority
* Estimated value
* Currency
* Probability of conversion
* Expected close date
* Next follow-up date
* Last contact date
* Tags
* Custom fields
* Notes
* Tasks
* Documents
* Communications
* Activity history
* Lost lead reason
* Creation date
* Last updated date

Support:

* Creating leads
* Editing leads
* Assigning leads
* Reassigning leads
* Bulk actions
* Searching
* Filtering
* Sorting
* Archiving
* Duplicate detection
* CSV import
* CSV export
* Lead conversion
* Saved views
* Lead ownership history

Create both a searchable table view and a Kanban pipeline view.

Every lead should have a dedicated detail page with a clear overview, contact information, activity timeline, notes, tasks, emails and documents.

Managers must be able to see who has contacted a lead, when they contacted them, what actions were taken and what needs to happen next.

10. Sales pipelines

Allow businesses to create multiple custom pipelines.

Example default pipeline:

1. New enquiry
2. Contact attempted
3. Contacted
4. Qualified
5. Meeting booked
6. Proposal sent
7. Negotiation
8. Won
9. Lost

Businesses must be able to:

* Create stages
* Rename stages
* Reorder stages
* Assign colours
* Set stage probabilities
* Configure required fields
* Define won and lost stages
* Move leads between stages
* Configure stage-specific automations later

Create a drag-and-drop Kanban board.

Each stage should display:

* Number of opportunities
* Total opportunity value
* Assigned employees
* Lead priority
* Overdue follow-ups

All stage changes should be recorded in the activity history.

11. Contacts and companies

Create a centralised contact database.

Contacts should be separate from sales opportunities so that a single contact can have multiple opportunities over time.

Support:

* Individual contacts
* Company records
* Multiple contacts per company
* Multiple opportunities per contact
* Contact communication history
* Contact notes
* Documents
* Tags
* Custom fields
* Duplicate detection
* Import and export

Design a clear relationship between contacts, companies, leads, opportunities and clients without unnecessarily duplicating data.

12. Tasks and follow-ups

Create a task management system integrated with CRM records.

Task types could include:

* Telephone call
* Email
* Meeting
* Follow-up
* Proposal
* Contract
* Payment reminder
* General task

Support:

* Due dates
* Due times
* Priorities
* Assigned employees
* Task descriptions
* Completion status
* Recurring tasks
* Reminders
* Overdue indicators
* Related leads and clients

Create a My Work page showing:

* Tasks due today
* Overdue tasks
* Upcoming tasks
* Leads requiring attention
* Recent assignments

Allow managers to view their team’s outstanding work.

13. Activity timeline and audit history

Every lead, contact and client should have a chronological activity timeline.

Record relevant events such as:

* Record creation
* Notes added
* Emails sent
* Emails received
* Calls logged
* Meetings booked
* Lead assignment changes
* Pipeline stage changes
* Tasks completed
* Documents uploaded
* Contracts signed
* Payments received

Record timestamps and the responsible user.

Maintain a separate, protected security audit log for sensitive actions such as:

* Permission changes
* Employee invitations
* Data exports
* Record deletions
* Integration changes
* Security settings changes
* Exceptional administrative access

Ordinary users must not be able to modify or delete security audit records.

14. Referral management

Create a referral management module.

Businesses should be able to:

* Create referral partners
* Generate unique referral links
* Create public referral forms
* Track submitted referrals
* Track referral conversion rates
* Associate referrals with leads
* Record referral commission agreements
* Track commission status
* Report on referral performance

Allow both customer referrals and professional referral partners.

Commission payments can initially be tracked manually.

15. Form builder

Create a simple, intuitive form builder.

Form types should include:

* General enquiry
* Referral submission
* Contact form
* Request a quote
* Client onboarding
* Project brief
* Customer feedback

Supported field types:

* Short text
* Long text
* Email
* Telephone
* Number
* Dropdown
* Multiple choice
* Checkbox
* Date
* File upload
* Consent checkbox

Allow businesses to:

* Customise form fields
* Add their logo
* Configure branding
* Configure required fields
* Generate a public shareable URL
* Generate website embed code
* Configure confirmation messages
* Set notification recipients
* Configure which pipeline receives submissions
* Configure lead assignment

Public submissions must use validated, rate-limited backend endpoints.

Include spam protection, file upload restrictions and appropriate consent management.

A public form must never expose private organisation data.

16. Client management and onboarding

When an opportunity is won, allow the business to convert it into a client relationship without duplicating existing contact information.

Each client should have:

* Contact information
* Company information
* Client status
* Assigned account manager
* Related projects
* Notes
* Documents
* Contracts
* Briefs
* Payment records
* Communication history
* Onboarding progress

Create reusable onboarding templates.

Example onboarding workflow:

1. Send welcome email.
2. Send terms and conditions.
3. Send contract.
4. Request signature.
5. Request deposit.
6. Send client brief.
7. Collect required assets.
8. Arrange kickoff meeting.

Allow businesses to customise their own onboarding workflows.

17. Document management

Use private Supabase Storage buckets.

Support:

* Contracts
* Terms and conditions
* Proposals
* Quotations
* Client briefs
* Invoices
* Project files
* Images
* General documents

Documents should support:

* Categories
* Tags
* Version history
* Upload date
* Uploaded by
* Related organisation
* Related contact
* Related lead
* Related client
* Related project
* Access permissions

Implement secure, time-limited signed URLs for private document access.

Validate file types and sizes.

Prevent unauthorised file access and cross-tenant storage access.

Plan for malware scanning and storage usage limits before commercial launch.

18. Contracts and electronic signatures

Initially implement:

* Contract uploads
* Reusable contract templates
* Terms and conditions templates
* Contract status tracking
* Signature status
* Expiry dates
* Renewal reminders
* Manual upload of signed documents

Later integrate a reputable electronic signature provider.

Support merge fields such as:

* Client name
* Company name
* Project name
* Project value
* Business details
* Date

Do not present a basic checkbox or typed name as a legally compliant electronic signature solution without appropriate supporting evidence and audit records.

19. Email integration

Plan two separate email systems.

Transactional email

Use Resend or an equivalent approved service for:

* Account invitations
* Notifications
* Enquiry acknowledgements
* Task reminders
* Automated follow-ups
* Client onboarding emails
* Contract reminders
* Payment reminders

Support verified sending domains and appropriate sender configuration.

Connected business mailboxes

Later allow individual employees to connect:

* Gmail
* Google Workspace
* Microsoft Outlook
* Microsoft 365

Use secure OAuth integrations.

Allow authorised users to:

* Send emails from their connected mailbox
* Receive and associate replies with CRM records
* View relevant email conversations
* Use reusable email templates
* Schedule follow-ups
* Track delivery status where available
* Automatically stop follow-up sequences when a recipient replies

Store OAuth tokens securely on the backend.

Implement token refresh, revocation, disconnect functionality and appropriate mailbox access scopes.

Do not expose email credentials in frontend code.

Avoid importing unrelated private employee emails into shared business records.

20. Email templates

Allow organisations to create reusable templates for:

* New enquiry acknowledgement
* First contact
* Follow-up
* Meeting confirmation
* Proposal follow-up
* Contract reminder
* Payment reminder
* Welcome email
* Review request
* Renewal reminder

Support dynamic variables such as:

* First name
* Company name
* Employee name
* Business name
* Payment link
* Contract link
* Meeting link

Include template previews and test sending.

21. Workflow automation

Design a simple trigger-condition-action automation system.

Eventually provide a visual automation builder.

Example triggers:

* New lead created
* Form submitted
* Lead assigned
* Pipeline stage changed
* No reply received
* Task overdue
* Contract unsigned
* Payment overdue
* Lead won
* Client created
* Project completed

Example conditions:

* Lead source
* Assigned employee
* Pipeline stage
* Lead value
* Tags
* Time since last contact
* Payment status
* Contract status

Example actions:

* Send email
* Create task
* Assign employee
* Change pipeline stage
* Add tag
* Notify manager
* Wait for a specified period
* Trigger webhook
* Start onboarding workflow

Example automation:

New enquiry received → Assign salesperson using round-robin allocation → Send acknowledgement email → Wait two working days → Check for reply → If no reply, send follow-up and create telephone call task.

Automations must support:

* Business hours
* Configurable delays
* Time zones
* Execution history
* Failure handling
* Retry limits
* Duplicate execution prevention
* Idempotency
* Rate limiting
* Pause and resume
* Manual cancellation
* Stop conditions
* Suppression lists
* Unsubscribe management where applicable

Use secure backend workers or scheduled functions.

Do not depend on a user having their browser open for automations to execute.

22. Payments

Keep SaaS subscription billing separate from customer payments.

SaaS subscriptions

Use Stripe Billing to allow businesses to subscribe to the platform.

Customer payments

Initially allow businesses to attach their own external payment links to CRM records.

Later integrate Stripe Connect so businesses can collect payments directly from their own customers.

Support:

* Deposit requests
* Payment links
* Payment status
* Payment history
* Payment reminders
* Partial payments where supported
* Outstanding balances
* Payment confirmation notifications

Never store raw card details.

Validate Stripe webhook signatures and ensure webhook processing is idempotent.

Do not mix funds belonging to different businesses.

23. Client portal

Plan a future branded client portal.

Clients should only be able to access their own authorised information.

Allow clients to:

* View project progress
* Complete onboarding tasks
* Submit briefs
* Upload documents
* View contracts
* Sign contracts through an approved integration
* Access payment links
* View invoices
* Approve work
* Communicate with the business

Client portal authentication and permissions must be separate from employee access.

Allow organisation-specific branding and potentially custom domains in future.

24. Reporting and analytics

Provide actionable business reports, including:

* Leads by source
* Leads by employee
* Conversion rates
* Sales pipeline value
* Won and lost opportunities
* Revenue
* Average deal value
* Average response time
* Average time to close
* Overdue follow-ups
* Employee activity
* Referral performance
* Lost lead reasons
* Monthly and annual comparisons

Allow authorised users to export reports.

Clearly define how each metric is calculated.

Do not fabricate dashboard figures or analytics.

25. Additional future features

Design the architecture to accommodate:

* Lead health scoring
* Stale lead detection
* Round-robin lead allocation
* Custom fields
* Custom roles
* Saved filters
* Global search
* Bulk editing
* Calendar synchronisation
* Meeting booking links
* Quotes and proposals
* Project management
* Recurring client tasks
* Customer renewal reminders
* Website enquiry attribution
* UTM tracking
* Daily sales summaries
* Review requests
* AI-generated lead summaries
* AI email drafting
* AI-suggested follow-up actions
* Public API
* Webhooks
* Third-party integrations
* White labelling
* Custom domains
* Mobile application or PWA

These are future capabilities, not immediate development requirements.

26. Subscription and monetisation

The application should eventually support configurable subscription plans.

Potential initial pricing structure:

* Solo: £9 per month
* Team: £29 per month
* Business: £59 per month

These prices are illustrative and must not be permanently hardcoded.

Support configurable limits for:

* Users
* Contacts
* Leads
* Storage
* Email sending
* Automations
* Forms
* Integrations
* Client portals
* Advanced reporting

Enforce subscription entitlements on the backend.

Support:

* Free trials
* Upgrades
* Downgrades
* Cancellation
* Subscription renewal
* Failed payments
* Grace periods
* Billing history
* Promotional codes

Avoid deleting customer data immediately when a subscription expires.

Design a clear data retention and account recovery policy.

27. Platform administration

Create a separate platform administration area in a later phase.

The platform owner should be able to view:

* Registered organisations
* Active subscriptions
* Trial accounts
* Subscription revenue
* User counts
* Storage usage
* Email usage
* Automation usage
* System errors
* Failed jobs
* Integration health
* Platform announcements

Allow controlled management of:

* Subscription plans
* Feature flags
* Usage limits
* Organisation suspension
* Support requests
* Platform settings

Platform administration must have strong authentication, mandatory MFA and comprehensive audit logging.

28. Security and UK GDPR

This application will store real customer and business information.

Security must be treated as a fundamental architectural requirement.

Implement or plan for:

* Supabase Row Level Security
* Strict tenant isolation
* Role-based access control
* Multi-factor authentication
* Input validation
* Secure file storage
* Rate limiting
* Protection against SQL injection
* Protection against cross-site scripting
* Appropriate CSRF protections
* Secure session handling
* Secure secret management
* Least-privilege access
* Dependency vulnerability scanning
* Security audit logging
* Database backups
* Backup restoration testing
* Error monitoring
* Data export
* Data deletion
* Data retention controls
* Consent records
* Email suppression lists
* Privacy settings

Design with UK GDPR, the Data Protection Act 2018 and PECR requirements in mind.

Distinguish between transactional communications and direct marketing.

Do not assume that consent is the only lawful basis for processing personal data.

Plan appropriate privacy notices, data processing agreements, subprocessors, retention policies and data subject request procedures.

Prefer suitable UK or European infrastructure regions where practical, while assessing any international data transfers.

Do not claim legal or regulatory compliance solely because technical features have been implemented.

Never use real customer information in development or automated tests.

29. Database architecture

Before implementation, design a properly normalised PostgreSQL database.

Consider entities for:

* Organisations
* User profiles
* Organisation memberships
* Invitations
* Roles
* Permissions
* Teams
* Contacts
* Companies
* Leads or opportunities
* Pipelines
* Pipeline stages
* Assignment history
* Clients
* Projects
* Tasks
* Notes
* Activities
* Audit logs
* Documents
* Document versions
* Contracts
* Forms
* Form fields
* Form submissions
* Referral partners
* Referrals
* Email accounts
* Email templates
* Email messages
* Automations
* Automation steps
* Automation executions
* Scheduled jobs
* Payments
* Subscriptions
* Notifications
* Tags
* Custom fields
* Custom field values
* Organisation settings
* Integration configurations

Do not blindly create every table immediately.

Review the entity relationships and identify where the model can be simplified.

Use appropriate:

* UUIDs
* Foreign keys
* Tenant-safe constraints
* Unique constraints
* Database indexes
* Timestamps
* Transaction boundaries
* Archiving and deletion strategies
* Pagination
* Database functions where appropriate

All schema changes must be version-controlled through Supabase migrations.

Avoid undocumented manual database changes.

Generate TypeScript database types from the Supabase schema.

30. Code quality and development standards

Use:

* Strict TypeScript
* Reusable components
* Modular architecture
* Consistent naming conventions
* Clear separation of concerns
* Centralised validation
* Centralised error handling
* Accessible UI components
* Environment-specific configuration
* Automated formatting
* Linting
* Unit tests
* Integration tests
* End-to-end tests

Avoid:

* Large monolithic components
* Duplicated business logic
* Unnecessary dependencies
* Hardcoded credentials
* Hardcoded organisation IDs
* Hardcoded user IDs
* Insecure permission checks
* Fake functionality
* Unnecessary architectural complexity
* Premature optimisation

Use Git throughout development.

Make small, meaningful commits.

Do not overwrite unrelated existing code or perform destructive operations without approval.

Maintain separate development, staging and production environments.

Never deploy untested changes directly to production.

31. Project documentation

Create and maintain:

* README.md
* CLAUDE.md
* .env.example
* docs/PRODUCT_SPEC.md
* docs/ARCHITECTURE.md
* docs/DATABASE.md
* docs/SECURITY.md
* docs/PERMISSIONS.md
* docs/ROADMAP.md
* docs/DEPLOYMENT.md
* docs/TESTING.md
* docs/INTEGRATIONS.md
* docs/CHANGELOG.md
* docs/DECISIONS.md

These documents must remain updated throughout development.

CLAUDE.md should provide persistent project instructions so future Claude Code sessions understand the architecture, coding standards, security requirements and current development status.

Record important architectural decisions and the reasons behind them.

Provide clear local development and independent deployment instructions.

32. Development roadmap

Do not attempt to build the entire platform in one pass.

Phase 0 — Planning and architecture

* Review the specification.
* Identify missing requirements.
* Identify technical and commercial risks.
* Recommend the final technology stack.
* Design the database architecture.
* Define tenant isolation.
* Define authentication and permissions.
* Design the application structure.
* Establish the design system.
* Estimate infrastructure and third-party service costs.
* Create the development roadmap.
* Establish testing and deployment strategies.

Phase 1 — Secure application foundation

* Project setup
* Git repository
* Supabase configuration
* Database migrations
* Authentication
* Email verification
* Password recovery
* MFA
* User profiles
* Organisation creation
* Workspace switching
* Employee invitations
* Roles and permissions
* Tenant isolation tests
* Application layout
* Responsive navigation
* Organisation settings

Phase 2 — Core sales CRM

* Dashboard
* Leads
* Sales pipelines
* Contacts
* Companies
* Lead assignment
* Tasks
* Notes
* Activity timelines
* Search and filters
* Basic reporting
* CSV import and export

This phase should produce a usable CRM that my boss’s sales team can begin testing.

Phase 3 — Client management

* Client records
* Referral management
* Public enquiry forms
* Referral forms
* Document storage
* Contract management
* Client briefs
* Onboarding workflows
* External payment links

This phase should produce a usable system for my own business.

Phase 4 — Communications

* Transactional email
* Email templates
* Notifications
* Scheduled reminders
* Automated follow-ups
* Gmail integration
* Microsoft Outlook integration
* Reply detection

Phase 5 — Advanced automation

* Automation engine
* Visual automation builder
* Round-robin lead assignment
* Scheduled jobs
* Conditional workflows
* Automation reporting

Phase 6 — Commercial SaaS functionality

* Stripe subscriptions
* Subscription entitlements
* Usage limits
* Platform administration
* Stripe Connect
* Feature flags
* Account lifecycle management
* Operational monitoring

Phase 7 — Advanced client functionality

* Client portal
* Electronic signatures
* Quotes and proposals
* Project management
* Advanced reporting
* AI functionality
* White labelling

Phase 8 — Production readiness

* Comprehensive security review
* Tenant isolation verification
* Performance testing
* Accessibility testing
* Backup and restoration testing
* Integration testing
* Privacy and data protection review
* Deployment documentation
* Production monitoring
* Commercial launch preparation

33. Testing and acceptance criteria

Before any phase is considered complete, verify that:

* Implemented features work with real backend data.
* Database migrations work correctly.
* TypeScript compiles without errors.
* Linting passes.
* Relevant automated tests pass.
* Permissions are enforced on the backend.
* Users cannot access unauthorised records.
* Organisations cannot access each other’s data.
* Private files cannot be accessed by unauthorised users.
* Error states are handled correctly.
* Loading states are handled correctly.
* The interface is responsive.
* No secrets are exposed.
* Documentation is updated.

Specifically create automated tests involving at least two independent organisations with different users and roles.

Attempt unauthorised cross-tenant reads, writes, deletes, file access and relationship creation.

Test permission escalation attempts.

Test revoked organisation membership.

Test MFA enforcement.

Do not treat successful frontend interactions as sufficient proof of backend security.

34. How I want you to work

You are responsible for helping me build and maintain this project over multiple development sessions.

For each development phase:

1. Review the existing code and documentation.
2. Explain the intended changes.
3. Identify risks and dependencies.
4. Implement the agreed functionality.
5. Run relevant tests.
6. Fix discovered issues.
7. Update documentation.
8. Commit the completed changes.
9. Summarise what was implemented.
10. Explain any outstanding issues.
11. Recommend the next development step.

Do not implement major features outside the agreed phase without approval.

Do not make unnecessary architectural changes.

Do not silently replace requested technologies.

Do not use placeholder functionality that appears to work but does not.

Do not claim that a feature is complete unless it has been implemented and tested.

If external credentials, Supabase access, paid services or configuration are required, explain exactly what I need to provide and how to configure them securely.

Never ask me to paste production secrets into chat or commit them to Git.

Use sensible defaults for minor decisions, but consult me before significant product, infrastructure, security or commercial decisions.

35. Your immediate task

Do not start building the full application yet.

Begin with Phase 0 only.

Review this entire specification and produce:

1. An assessment of the product vision.
2. Your recommended final technology stack.
3. A proposed system architecture.
4. A proposed database entity relationship model.
5. A multi-tenant security strategy.
6. An authentication and permission strategy.
7. A proposed project folder structure.
8. A UI/UX design direction.
9. A realistic MVP feature list.
10. A phased development roadmap.
11. Estimated ongoing infrastructure and third-party service costs at different customer volumes.
12. Potential technical, security and commercial risks.
13. Any improvements or simplifications you recommend.
14. The initial project documentation.
15. A list of decisions or information you genuinely need from me before implementation.

Challenge my requirements where appropriate. If there is a simpler, more secure or more cost-effective way of achieving something, explain it.

Do not overengineer the initial release.

The priority is to deliver a secure, reliable, professional CRM that my boss’s sales team and my own business can use as soon as reasonably possible, while establishing a foundation for a larger commercial SaaS product.

Present your proposed plan and wait for my approval before beginning Phase 1.