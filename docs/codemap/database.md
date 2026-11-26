# Database (prisma)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## prisma/schema
prisma/schema/audit.prisma — Models AuditLog and Proposal (audit trail and proposed changes)
prisma/schema/base.prisma — Shared enums: workspace and user status, permission action, actor type, audit channel, proposal source and status
prisma/schema/crm-company.prisma — Models for companies, former names, addresses, SharePoint folders and note tabs
prisma/schema/crm-contact.prisma — Models for contacts, contact details, company links, duplicate decisions and merges
prisma/schema/crm-enums.prisma — CRM enums such as entity type, company status and stage, risk rating, address and contact type
prisma/schema/crm-other.prisma — Models for communications, the ACRA register mirror and its sync state
prisma/schema/crm-structure.prisma — Models for officers, share capital, shareholders, auditor and charges
prisma/schema/identity.prisma — Models for users, memberships, roles, role permissions, sessions and password-reset tokens
prisma/schema/platform.prisma — Models for connectors, stored files, outbox email and job runs
prisma/schema/workspace.prisma — Workspace model

## prisma/seed-data
prisma/seed-data/client.ts — Seed-only Prisma client
prisma/seed-data/counts.ts — Counts seeded rows

## prisma/seed-data/crm
prisma/seed-data/crm/acra-client-row.ts — Builds the ACRA register row for a seeded client company
prisma/seed-data/crm/acra-entities-data.ts — The 20 made-up ACRA register rows (11 clients + 9 non-clients) for the seed
prisma/seed-data/crm/acra-entity-seed.ts — Type of one made-up ACRA register row
prisma/seed-data/crm/acra-iso-date.ts — Turns "12 Feb 2016" into "2016-02-12" for the ACRA seed
prisma/seed-data/crm/acra-non-client-rows.ts — Made-up ACRA rows for companies that are not clients yet
prisma/seed-data/crm/acra-postal-code.ts — Reads the six-digit postal code from the end of an address
prisma/seed-data/crm/acra-entities.ts — Seed step: upserts the sample ACRA entities by workspace and UEN
prisma/seed-data/crm/communications.ts — Seeds made-up mail threads matched to companies
prisma/seed-data/crm/companies-data.ts — Made-up company, officer and shareholder seed data (Kopi Lane Holdings and others)
prisma/seed-data/crm/companies.ts — Upserts the seed companies with their registered address
prisma/seed-data/crm/contact-detail-upsert.ts — Upserts one contact detail (email or phone) for a seed contact
prisma/seed-data/crm/contact-upsert.ts — Upserts one seed contact, encrypting and hashing any ID number
prisma/seed-data/crm/contacts-data.ts — Made-up people and corporate contacts for seeding
prisma/seed-data/crm/contacts.ts — Seeds contacts, their email and phone details and company links
prisma/seed-data/crm/officers.ts — Seeds company officers linked to seed contacts
prisma/seed-data/crm/parse-fye.ts — Parses a "30 Jun" style year end into day and month
prisma/seed-data/crm/parse-sg-address.ts — Splits a Singapore address string into address parts
prisma/seed-data/crm/registered-address.ts — Upserts a company's registered address from a full address string
prisma/seed-data/crm/seed-date.ts — Turns "12 Feb 2016" into a Singapore-midnight Date
prisma/seed-data/crm/shareholders.ts — Seeds share capital and shareholders per company
prisma/seed-data/crm/types.ts — Types for seed functions (raw client and user-id map)

## prisma/seed-data
prisma/seed-data/describe-database-target.ts — Formats host:port/database for log lines without credentials
prisma/seed-data/env.ts — requireEnv()
prisma/seed-data/expand-grants.ts — Expands permission grants into unique resource|action keys
prisma/seed-data/grant-type.ts — Types for a permission grant
prisma/seed-data/guard.ts — Refuses to seed port 5433
prisma/seed-data/password-hash-for.ts — Returns a bcrypt hash, reusing the stored one when it still matches
prisma/seed-data/require-id.ts — Looks up an id in a map or throws
prisma/seed-data/roles.ts — Roles and permission matrix
prisma/seed-data/sync-permissions.ts — Adds missing and removes stale permission rows for a role
prisma/seed-data/users.ts — Made-up demo users
prisma/seed-data/workspaces.ts — Demo workspaces upsert

## prisma
prisma/seed.ts — Seeds made-up demo data; idempotent
prisma/schema/work-calendar.prisma — Business calendar and holiday models
prisma/schema/work-catalog.prisma — Service family and variant models
prisma/schema/work-enums.prisma — Enums for services, deadlines, responsibility and tasks
prisma/schema/work-rules.prisma — Deadline rule, version, parameter and milestone models
prisma/schema/work-services.prisma — Client service, cycle, deadline occurrence and financial period models
prisma/schema/work-tasks.prisma — Task pipeline, task, stage, checklist and outcome models
