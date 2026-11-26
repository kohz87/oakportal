# Oakcloud to Oakportal migration runbook

For the demo machine first, then the real machine. Oakportal is internal only, so switch-over means the migrated data
matches Oakcloud (WORKPLAN 5 and 7.2 to 7.4).

Never put a real URL, key or ID number in this file, in a ticket or in a chat. Use placeholders such as <slug>.

## 0. Rules that protect the source

- The migrator reads Oakcloud through SOURCE_DATABASE_URL only, in a read-only transaction. It never writes to the source.
- A source on port 5433, or with "oakcloud" in its host or database name, is refused unless MIGRATION_ALLOW_REAL_SOURCE=yes is set. Set it only on the demo or real machine, and only for the run.
- The source must never be the Oakportal database. The migrator refuses that.
- Every connection URL (source, target, app) must spell out the host, port, database and user, and may carry only the query parameters sslmode, application_name and schema. A URL with host, port, hostaddr, dbname, options, service or any other parameter is refused, and so is a run with PGHOST, PGHOSTADDR, PGPORT, PGDATABASE, PGSERVICE or PGSERVICEFILE set in the environment. The connection uses the checked values, not the raw URL, so nothing can change the host or port after the check (review B2).
- The source connection runs one SELECT at a time; a statement with a semicolon is refused (N8).
- Reports (scripts/migration/reports/) hold ids and counts from real data. They are git-ignored. Keep them on the machine.

## 1. Environment

Set these in the Oakportal app .env (or in the shell for the run). Values are examples only.

| Variable | Used by | What it is |
| --- | --- | --- |
| DATABASE_URL | migrate, verify, app | Oakportal database (the target). Its port must be in OAKPORTAL_DB_PORTS. |
| OAKPORTAL_DB_PORTS | app | Allowed Oakportal database ports, comma separated. Default is the Oakportal container port. |
| ENCRYPTION_KEY | migrate, verify, app | Oakportal encryption key. ID numbers and connector secrets are encrypted with it, and the ID hash depends on it. Set it once and never change it after migrating. |
| STORAGE_PATH | migrate, verify, app | Folder where Oakportal keeps files (default ./storage). Use the same value for every run. |
| SOURCE_DATABASE_URL | migrate, verify | Oakcloud database, read only. Example: postgresql://<user>:<password>@<host>:<port>/<database> |
| MIGRATION_ALLOW_REAL_SOURCE | migrate, verify | Set to yes on the demo or real machine, for the Oakcloud database only. Never set it by default. |
| SOURCE_TENANT_SLUG | migrate, verify | The Oakcloud tenant to copy. Required when the source holds more than one tenant; set it for every run, migrate and verify alike, so both read the same tenant. |
| SOURCE_UPLOADS_DIR | migrate, verify | Folder that holds Oakcloud's uploaded files. It must be the uploads root, not a tenant folder: keys in the source already start with the tenant id (for example <tenant-id>/companies/...), so the folder must contain those tenant folders. Without it files are not copied and verify reports them as NOT CHECKED. |
| SOURCE_ENCRYPTION_KEY | migrate | Oakcloud's ENCRYPTION_KEY. Needed to re-encrypt connector secrets. Without it no connector is migrated and the report says so. |
| MIGRATION_DEBUG | migrate | Optional. 1 prints the table, the source id, the Prisma error code and the names of the fields it names for a failed row. It never prints the error message or any row value (N9). |

Set the variables for one run only where you can. Never print them, paste them into a ticket, or commit them.

## 2. Before you start (backup)

1. Stop Oakcloud writes for the final run (not for a demo run). Note the time.
2. Back up the Oakportal database, so a bad run can be undone:
   pg_dump --format=custom --file=<backup-folder>/oakportal-before-migration-<date>.dump "<DATABASE_URL>"
3. Back up the Oakcloud database read-only with its own tools (pg_dump only reads), and keep it offline.
4. Copy STORAGE_PATH and SOURCE_UPLOADS_DIR (or confirm they are backed up).
5. Keep the backup folder off the shared drive. It holds real personal data.

## 3. Prepare Oakportal

1. Install the app and apply the schema: npm ci, then npx prisma migrate deploy (the target database must be empty of other data for this workspace).
2. Check the app starts: npm run typecheck. Stop the app while migrating.
3. The migrator creates the workspace (slug <slug>, id equal to the Oakcloud tenant id) with the standard roles if it is missing.

## 4. Dry run

    npx tsx scripts/migration/migrate/run.ts --workspace-slug <slug> --dry-run

- Writes nothing to Oakportal. It reads the source, shows the count per table and writes a report to scripts/migration/reports/.
- Read the report's Warnings. Each warning names a column, a row or a rule that was left empty or skipped.
- Settle every open decision in docs/migration/MAPPING.md section 4 before the real run (D-01 password hashes first).
- Stop here if a count is far from the source, or if an error names a setting you have not set.

## 5. Run

    npx tsx scripts/migration/migrate/run.ts --workspace-slug <slug>

- Safe to repeat: rows are matched by id, and files are matched by a stable id from the workspace and the source path.
- Use --only <module> (identity, crm, work, docs, esigning, forms, money, audit) only to re-run one module. A full run is what verify expects.
- The run ends with a report: scripts/migration/reports/<timestamp>.md and .json.

## 6. Verify

    npx tsx scripts/migration/verify/run.ts --workspace-slug <slug>

- Reads the source (read only) and the Oakportal database (read only). Writes scripts/migration/reports/verify-<timestamp>.md and .json.
- Exit code 0: nothing unexpected differs. Exit code 1: read the findings.
- Rows in the recycle bin: migrated rows that Oakcloud had soft-deleted are put in the bin with deletedAt set to the migration run time (R18). Verify does not compare deletedAt, and reports how many matched rows sit in the bin (summary "Rows in recycle bin", and the "In bin" column per table).
- Reading mismatch values (--show-masked): by default a mismatch shows only a length and a tag, never the value. When you must see what differs, on the demo machine only, add the opt-in flag:

      npx tsx scripts/migration/verify/run.ts --workspace-slug <slug> --show-masked

  With it a mismatch shows its source and target values: ID-number shapes are masked (S1234567A shows as S****567A), emails keep the first letter and the domain (j***@domain), and all other text, dates and JSON are shown, cut to 120 characters. Secret, hash, ciphertext and token fields are never shown, with or without the flag. Names, addresses and notes are real client data, so keep that report file local on the demo machine: do not copy it, attach it to a ticket or paste it into a chat, and delete it once the fix is done. Run without the flag when you only need pass or fail.
- Sensitive data: verify flags any NRIC/FIN-shaped string in a migrated JSON column (finding kind sensitive; the value is never shown), and its reports never print text, dates or JSON values, only a length and a tag (S6).
- What it checks: rows per table against the latest migrator report for that table; every mapped field of companies, contacts, officers, shareholders, deadlines, client services, billing occurrences, envelopes and documents; ID numbers (decrypted and compared with the source, never printed); files (SHA-256 and size of the source file against the stored file and the bytes in STORAGE_PATH).
- Findings kinds:
  - mismatch: a field, hash or file differs. Fix the data or the rule, then re-run.
  - missing-in-target: the mapping writes a row the workspace does not hold. Re-run the migrator.
  - count: the report and the mapping disagree on written or skipped rows. Re-run the migrator; if it persists, the mapping changed since the report.
  - source-drift: the source has a different number of rows from the last report. Oakcloud changed after the run. Re-run the migrator and verify.
  - no-report: no migrator report has the table. Run the full migrator.
  - file: a file reference is missing, or its bytes are not readable. Check SOURCE_UPLOADS_DIR and STORAGE_PATH, then re-run.
  - not-checked: a check could not run (for example SOURCE_UPLOADS_DIR is not set). It counts as a failure until it runs.
  - sensitive: a migrated JSON column holds an NRIC/FIN-shaped string. Scrub it in the migrator rule for that table (audit and extraction are already scrubbed) and re-run.
  - extra-in-target: informational. Workspace rows that verify did not match to a source row (for example rows created in Oakportal after the migration).
- The "Expected differences" section lists rows skipped on purpose (for example a second contact with the same ID number, whose ID-number fields are left empty, R6). These do not fail the check.

## 7. Fix and re-run

1. Read the findings in the verify Markdown report. Group them by kind and table.
2. Fix the cause: the source (if Oakcloud data is wrong, record it for Oakcloud, not Oakportal), the file (restore it into SOURCE_UPLOADS_DIR), the setting (set the variable and run again), or the code (the migrator or the mapping; record the decision in docs/migration/MAPPING.md).
3. Re-run the migrator (step 5), then verify (step 6). Repeat until verify exits 0.
4. Known limit: a re-run keeps stored files it already wrote. It does not replace a stored file whose source bytes changed, and it does not write back bytes that are missing from STORAGE_PATH. verify reports both. If that happens before switch-over, restore the Oakportal backup from step 2, remove the workspace's files from STORAGE_PATH, and run from step 4 again.

## 8. Staff walkthrough (demo machine, before switch-over)

Work through the list with two or three staff members. A page is ticked only when the staff member has compared the Oakportal screen with the Oakcloud page and the records match (the source list is docs/migration and COMPARISON.md).

- [ ] Home: Oakportal dashboard opens; Oakcloud's redirect to Companies is replaced by the dashboard.
- [ ] Clients › Companies: all migrated companies are listed with name, UEN, status, incorporation date and capital (S$ format).
- [ ] Clients › Company detail: profile, contact details, officers, shareholders, services, documents, e-signing and billing tabs show the migrated records.
- [ ] Clients › Add company: a new company can be entered (sections as steps); the BizFile upload goes to the Intake inbox.
- [ ] Clients › Contacts: migrated contacts, types, nationality and companies match. ID numbers show masked (for example S••••421D).
- [ ] Clients › Contacts › Review duplicates: the duplicate ID-number pair is listed as an expected difference.
- [ ] Clients › ACRA records: the migrated records (none if the source had none) and export work.
- [ ] Clients › Communication: the migrated communication log is visible.
- [ ] Work › Tasks: migrated tasks show the company, pipeline, stage, owner and due date. The board view works.
- [ ] Work › Pipelines: migrated pipelines and their stages open in the builder.
- [ ] Work › Services: active, paused and ended services match Oakcloud's roster.
- [ ] Work › Deadlines: the four views (Table, Calendar, Matrix, Workload) show migrated occurrences with the same status and due date.
- [ ] Money › Billing: open, billed, waived and overdue occurrences match; amounts show in S$ with the cents rounding of R5.
- [ ] Money › Exchange rates and Chart of accounts: migrated rates and accounts match.
- [ ] Documents › Document vault: the processing queue, a migrated document, its page viewer, extracted fields and tags open; the file downloads and its size matches.
- [ ] Documents › Document generation › Generated: migrated generated documents open; finalized and archived states match.
- [ ] Documents › Document generation › Generate: the templates and presets from Oakcloud are listed (rebuilt templates are not copied).
- [ ] Documents › E-signing: migrated envelopes show their status, recipients and completion documents; completed envelopes download their signed PDF.
- [ ] Documents › Forms: migrated forms and submissions open; uploaded files download.
- [ ] Setup › People › Users and Roles: migrated users sign in or are invited again; each has the role Oakcloud gave them (the highest one).
- [ ] Setup › Templates: document templates and partials are listed.
- [ ] Setup › Services: service families, variants, deadline rules and the business calendar match.
- [ ] Setup › System: connectors show as set up or as not migrated (see the report); audit log entries are listed with their dates.
- [ ] Client links: a copied document request, signing link or form link is re-sent from staff (links are re-issued, see D-10 and section 9).
- [ ] Mobile and small screens: the main screens work at 390 px width.

Record each unchecked item and its reason in the migration notes. Re-run from step 5 after a fix.

## 9. Switch-over

Only after a final run with verify exit 0 and the walkthrough checklist complete.

1. Freeze Oakcloud (no writes) and note the time. Run the migrator once more (step 5), then verify (step 6).
2. Start Oakportal in staff mode for the local network and check the sign-in works.
3. Set the client-link base URL (APP_PUBLIC_URL) and start the public process behind the firewall port forward (HTTPS).
4. Tell staff which links were re-issued: document requests and signing links are copied with new tokens, and nothing is re-sent automatically.
5. Password hashes: bcrypt hashes carry over. Argon2id hashes do not verify until decision D-01 in docs/migration/MAPPING.md is settled; affected users use a password reset.
6. Set up SMTP in Setup > Connectors (until then mail goes to the local outbox). Set up any connector the migrator did not copy.
7. Keep the Oakcloud database and the migration backup offline for the agreed retention period. Do not delete them during switch-over.
8. Review the recycle bin within 30 days: Setup > Recycle bin lists every migrated row that Oakcloud had soft-deleted (the migration report lists the count per table and the original Oakcloud deletion dates). Restore what staff still need; the nightly bin purge permanently deletes the rest 30 days after the migration run, together with its stored files. Put the date in the migration notes. A re-run of the migrator keeps the original bin time of rows already in the bin.
9. Record the verify report name and the walkthrough checklist in the migration notes.
