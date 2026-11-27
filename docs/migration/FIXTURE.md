# Migration fixture (oakcloud_fixture)

A made-up copy of Oakcloud's database shape, used to test the migration without touching the real source. All names, UENs, NRIC/FIN/passport numbers, emails and amounts are invented.

## What it is
- Database `oakcloud_fixture` on Oakportal's own container (127.0.0.1:5434). Never the Oakcloud container (port 5433).
- Schema: generated from a copy of Oakcloud's `prisma/schema.prisma` with `prisma migrate diff --from-empty`. Oakcloud's code is never run. The DDL reflects the schema file only, so anything that exists only in Oakcloud's SQL migrations is absent.
- Files: `scripts/migration/fixture/`. Scratch output goes to `scripts/migration/fixture/.tmp/` (git-ignored): the schema copy, generated SQL, and uploaded files under `.tmp/uploads/<storage key>`.

## How to create and seed it
Run from the Oakportal app folder (`app/`). The connection comes from the app's `.env` `DATABASE_URL`, which must use port 5434.

1. Create the database and apply the schema:
   ```
   npx tsx scripts/migration/fixture/create-fixture-db.ts
   ```
   If the fixture already has tables, the schema is not applied again.
2. Seed the made-up data (only into an empty fixture, in one transaction):
   ```
   npx tsx scripts/migration/fixture/seed-fixture.ts
   ```
   The script prints the row count of every table that has rows.
3. Start again from scratch (drops and recreates `oakcloud_fixture` only, then re-run steps 1 and 2):
   ```
   npx tsx scripts/migration/fixture/create-fixture-db.ts --reset
   npx tsx scripts/migration/fixture/seed-fixture.ts
   ```

The schema path defaults to `/home/raven/oaktree/oakcloud/prisma/schema.prisma`. Set `OAKCLOUD_SCHEMA_PATH` to use another copy.

## What the seed contains
- 1 tenant (Juniper Corporate Services, fixture; plus the second tenant below), 3 staff users (shared made-up password, stored as bcrypt), 3 roles with 15 permissions.
- 8 companies with former names, registered addresses, officers, shareholders, share capital and one charge.
- 10 contacts (9 people and 1 corporate) with made-up NRIC, FIN, passport and UEN numbers. Contact 2 (Daniel Ong) has NRIC "S 8812345 D", which normalises to the same value as contact 1 (Mei Ling Tan), "S8812345D". Use it to test duplicate detection.
- Communications and two client requests; service families, variants, fee templates, a business calendar, and two deadline rules with published versions.
- Client services with fee lines, service cycles, deadline occurrences (two completed with notes), and billing occurrences (billed, open, waived).
- 3 source documents and 3 PDFs in `.tmp/uploads`; 2 generated documents and 1 document template.
- 1 completed e-signing envelope with two signers, fields and values, nine events, and the signed and certificate PDFs.
- 1 published form with 3 fields, 2 submissions and 1 uploaded file.
- Audit rows that point at the seeded records.

## Setup, documents and e-signing extras
- A second tenant ("Other Firm", slug other-fixture) with its own connector, model config and usage log, which must not be copied. The backup import copies both tenants; the database path (run.ts, verify/run.ts) needs `SOURCE_TENANT_SLUG=juniper-fixture`.
- Connectors with secrets encrypted by the made-up source key: OpenRouter (default), SharePoint, a deleted Anthropic connector, a Google connector (no Oakportal equivalent) and a shared connector with no workspace. The key is created on first seed in `.tmp/source-encryption-key` (git-ignored, never a real key); pass its content as `SOURCE_ENCRYPTION_KEY` when you read the fixture database directly. A fixture backup carries the secrets unlocked, so the import needs no key.
- A made-up backup of this fixture: `npx tsx scripts/migration/fixture/make-oakcloud-backup.ts` writes `.tmp/fixture.oakbackup` (password in `.tmp/backup-password.txt`, or FIXTURE_BACKUP_PASSWORD). Import it with `import-backup.ts` (see RUNBOOK.md) into a TEST database only.
- A custom role "Filings Reviewer" with manage, export and an unknown-resource grant, and a member who holds it; a company SharePoint folder; a letterhead with a local logo and an external header image.
- Comments (the reply's id sorts before its parent), a draft, a generation batch with a finished item and one still generating; processing records with a tag, a link, a duplicate decision, state events and three extractions (two on one document).
- A second envelope document with a signed copy and no artifact (R16), SharePoint filings and email deliveries (one pending each) with an attempt, and a form URL health row.

## Safety
- Both scripts connect only to `oakcloud_fixture` on port 5434 and check the database name before writing.
- The seed never truncates or deletes. It refuses a populated fixture.
- No script connects to a source database.
- Credentials are read from `.env` in code and never printed.

## Row counts after the seed
Printed by `seed-fixture.ts` on each run. They are not stored in this document, so they stay correct when the seed changes.
