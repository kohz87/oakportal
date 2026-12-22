# Oakcloud to Oakportal migration runbook

For the demo machine first, then the real machine. Oakportal is internal only, so switch-over means the migrated data
matches Oakcloud (WORKPLAN 5 and 7.2 to 7.4).

The data travels in an Oakcloud full backup file (.oakbackup). Oakportal never connects to an Oakcloud database.

Never put a real URL, key, password or ID number in this file, in a ticket or in a chat. Use placeholders such as <slug>.

## 0. Rules that protect the source

- The only input is an Oakcloud full backup (format "oakcloud-full-backup", version 1). Oakportal reads it read only: it decrypts and checks the whole file first, extracts it into a staging folder, and removes that folder when the import ends, whatever the outcome. Nothing in it is trusted until the file's authentication tag checks out, and every entry name is checked against path traversal.
- The migrator has no way to open a connection to an Oakcloud database. The one database connection it can open is to the made-up fixture (oakcloud_fixture on 127.0.0.1 or localhost, port 5434), for tests only. There is no override switch.
- Every workspace in the backup is imported, each into the Oakportal workspace with the same id. A repeat import changes nothing that is already copied.
- A backup that lists an Oakcloud database update this Oakportal build does not know (a newer Oakcloud) is refused, and the report names each unknown update. Ask for the importer to be updated (the column map is regenerated from Oakcloud's schema; see README.md) and try again. A known update the backup lacks (an older Oakcloud) is not refused: see "Older Oakcloud backups" in section 5.
- The backup password is typed each time. It is never stored, never an argument and never an environment variable. A wrong password or a damaged file is refused with a plain message and leaves no files behind.
- Reports (scripts/migration/reports/) hold ids, counts and reasons from real data; never row values, ID numbers or secrets. They are git-ignored. Keep them on the machine.
- Connection URLs for Oakportal (DATABASE_URL) must spell out the host, port, database and user, and may carry only the query parameters sslmode, application_name and schema (review B2).

## 1. Environment

Set these in the Oakportal app .env (or in the shell for the run). Values are examples only.

| Variable | Used by | What it is |
| --- | --- | --- |
| DATABASE_URL | import, app | Oakportal database (the target). Its port must be in OAKPORTAL_DB_PORTS. |
| OAKPORTAL_DB_PORTS | app | Allowed Oakportal database ports, comma separated. Default is the Oakportal container port. |
| ENCRYPTION_KEY | import, app | Oakportal encryption key. ID numbers and connector secrets are encrypted with it, and the ID hash depends on it. Set it once and never change it after importing. |
| STORAGE_PATH | import, app | Folder where Oakportal keeps files (default ./storage). Use the same value for every run. |
| OAKCLOUD_IMPORT_MAX_BYTES | import | Optional. Cap on the decompressed size of one backup, in bytes (default 50 GB). |
| OAKCLOUD_IMPORT_ENABLED | app | Optional off switch for Setup › Backup › Import from Oakcloud: set false after the switch-over. On by default. |
| MIGRATION_DEBUG | import | Optional. 1 prints the table, the source id, the Prisma error code and the names of the fields it names for a failed row. It never prints the error message or any row value (N9). |

Free disk space: the import extracts the whole backup into a staging folder (the system temp folder by default) before it reads it. Make sure that folder has room for the decompressed backup (the CLI uses the system temp folder; TMPDIR changes it).

## 2. Make the backup in Oakcloud

1. In Oakcloud, open Admin › Backup and make a full backup. Choose a strong password and keep it safe: it is the only way to open the file.
2. For the final run, stop Oakcloud writes first and note the time. A demo run does not need that.
3. Download the .oakbackup file to the machine that runs Oakportal. Keep it off the shared drive: it holds real personal data. Delete it once the migration is signed off (step 9).
4. Oakcloud unlocks connector secrets inside the password-locked archive, so no Oakcloud key is needed. A secret Oakcloud could not unlock is counted as locked in the report; that connector is not migrated.

## 3. Before you start

1. Back up the Oakportal database, so a bad import can be undone:
   pg_dump --format=custom --file=<backup-folder>/oakportal-before-migration-<date>.dump "<DATABASE_URL>"
2. Copy STORAGE_PATH (or confirm it is backed up).
3. Keep the backup folder off the shared drive. It holds real personal data.

## 4. Prepare Oakportal

1. Install the app and apply the schema: npm ci, then npx prisma migrate deploy.
2. Check the app starts: npm run typecheck. For a large import, stop the app while it runs (the CLI) or use the screen (it runs as a background job).
3. The import creates each workspace (the slug from Oakcloud, the id equal to the Oakcloud workspace id) with the standard roles if it is missing.

## 5. Import

Preview first, then import. Both read the whole backup; only the import writes.

**In the app (Setup › Backup › Import from Oakcloud).** Upload the .oakbackup (it streams to disk, with no 30 MB limit) or pick one already in the imports folder, type the password, and run the preview (a dry run). Read the report: the workspaces, the count per module, the warnings and any blocker. Then run the import, typing the confirmation word IMPORT. The import runs as a background job; when it finishes the report and the verification result are shown. Only one import runs at a time.

**From a terminal (CLI).**

    npx tsx scripts/migration/migrate/import-backup.ts --backup <file.oakbackup> --dry-run
    npx tsx scripts/migration/migrate/import-backup.ts --backup <file.oakbackup>

- The password is asked at a no-echo prompt, or piped on stdin (for example from a file readable only by you). It is never an argument.
- The import goes into the database in DATABASE_URL. Use the test database for a rehearsal.
- Exit code 0: no blocker and every workspace verified. Exit code 1: read the blockers and findings.
- The report is printed and written to scripts/migration/reports/oakcloud-import-<timestamp>.json.

What the import does, in order: opens the backup and checks the password and the file; checks the Oakcloud schema against the recorded list; for each workspace in the backup copies identity, crm, setup, work, docs, esigning, forms, money and audit, in that order (parents before children); then verifies each workspace against the backup. A dry run writes nothing and skips verification (there is nothing copied to check).

- Read the report's warnings. Each names a table and a rule that left a column empty or skipped a row, with a count.
- Settle every open decision in docs/migration/MAPPING.md section 4 before the real run (D-01 password hashes first).
- Stop after the preview if a count is far from what you expect, or if there is a blocker.
- Safe to repeat: rows are matched by id, users by email, and files by a stable id from the workspace and the source path.

**Older Oakcloud backups.** A backup made by an Oakcloud that lacks some of the updates this importer knows is supported, within the known migration history (scripts/migration/migrate/source/backup/known-oakcloud-migrations.ts). The report's first warning says how many updates the backup lacks and names them. The importer knows what each update creates, adds, renames and drops (migration-changes.ts, generated from Oakcloud's migration.sql files with scripts/migration/column-map/generate-column-map.ts, read only):
- A table that a missing update creates is read as empty. A warning names the table and the update (for example document_template_presets, created by 20261119130000_document_template_presets).
- A column that a missing update adds is read as its default (for example version 1 on document_template_presets), or empty when it has none. A warning names the column and the update.
- A table or column that a missing update renames is read under its older name. A table or column that a missing update drops, and that the backup still holds, is not imported, and a warning says so.
- A table or column that is missing for any other reason is a blocker. The message names the table (or column) and says the backup does not match this importer. Nothing is guessed; get a new backup or ask for the importer to be fixed.
- A backup from a newer Oakcloud (an update this importer does not know) is still refused.
So an "empty" count in the report for those tables is expected, not a loss: the older Oakcloud had no such data. To rehearse, `npx tsx scripts/migration/fixture/make-oakcloud-backup.ts --older 2 --out <file>` makes a made-up fixture backup that lacks what the last 2 updates add.

## 6. Verify

The import verifies every workspace it copied and reports, per workspace, passed or failed with the number of unexpected findings. Verification reads the backup and the Oakportal database and writes to neither.

- Rows in the recycle bin: migrated rows that Oakcloud had soft-deleted are put in the bin with deletedAt set to the import run time (R18). Verify does not compare deletedAt.
- Re-importing: a workspace that already exists is overwritten with the backup's values for every row that came from the backup, so edits made in Oakportal to those rows are lost; people already in Oakportal and rows no longer in the backup are left as they are. The preview and the Import now form say so, and the report counts rows created and rows overwritten per table. The report counts people already in Oakportal as "already there, left as they were", not as overwritten. The person who clicked Import now becomes Admin only of workspaces this run created (including one whose import then failed part way; a re-run of the same backup grants the person who ran the first run); for a workspace that already existed, an Admin of it adds them.
- Sensitive data: the migrator keeps imported JSON exactly as it is, and the app masks ID numbers (S••••567A) when it shows them. Verify counts the JSON values that hold an NRIC/FIN-shaped string and reports one informational warning per table (kind sensitive, "N values hold an ID number; the app masks them on display"); it does not fail the check. Verify never prints text, dates or JSON values, only a length and a tag (S6). The import report lists findings by table, id, field and kind only.
- What it checks: rows per table against this import's own counts; every mapped field of companies, contacts, officers, shareholders, deadlines, client services, billing occurrences, envelopes and documents; ID numbers (decrypted and compared with the source, never printed); files (SHA-256 and size of the file in the backup against the stored file and the bytes in STORAGE_PATH).
- Finding kinds:
  - mismatch: a field, hash or file differs. Fix the data or the rule, then import again.
  - missing-in-target: the mapping writes a row the workspace does not hold. Import again.
  - count: the import and the mapping disagree on written or skipped rows. Import again; if it persists, the mapping changed.
  - source-drift: the source has a different number of rows from the import's count.
  - no-report: no count exists for the table. Run a full import.
  - file: a file reference is missing, or its bytes are not readable. Check that the file is in the backup (the manifest lists files Oakcloud could not read as skipped) and STORAGE_PATH, then import again.
  - not-checked: a check could not run. It counts as a failure until it runs.
  - sensitive: informational. A table has JSON values that hold an NRIC/FIN-shaped string (the count is given). They are kept as imported and the app masks them on display; nothing to fix.
  - extra-in-target: informational. Workspace rows that verify did not match to a source row (for example rows created in Oakportal after the import).
- The "expected differences" are rows skipped on purpose (for example a second contact with the same ID number, whose ID-number fields are left empty, R6). These do not fail the check.

## 7. Fix and re-run

1. Read the blockers and the verification findings in the import report. Group them by kind and table.
2. Fix the cause: the source (if Oakcloud data is wrong, record it for Oakcloud, not Oakportal; make a new backup after the fix), the setting (set the variable and run again), or the code (the migrator or the mapping; record the decision in docs/migration/MAPPING.md).
3. Import again (step 5). Repeat until every workspace verifies. An import that stopped part way is safe to repeat.
4. Known limit: a re-import keeps stored files it already wrote. It does not replace a stored file whose bytes changed in a newer backup, and it does not write back bytes that are missing from STORAGE_PATH; verify reports both. If that happens before switch-over, restore the Oakportal database backup from step 3, remove the workspace's files from STORAGE_PATH, and import from step 5 again.

### 7a. Start one workspace again from scratch (purge)

Use this when a workspace was imported and has to be imported again from nothing (for example after a mapping fix), instead of restoring the whole database.

1. Make a database backup first (step 3). The purge deletes for good.
2. Dry run, which changes nothing and prints counts per table only:
   `npx tsx scripts/migration/repair/purge-workspace.ts --workspace <slug> --dry-run`
3. The real run, with the same counts: `npx tsx scripts/migration/repair/purge-workspace.ts --workspace <slug> --yes`. Add `--audit-workspace <other-slug>` to choose which workspace keeps the audit entry (default: the workspace the import was started in, else the oldest other active workspace; with none, no entry is written).
4. Import the same backup again (step 5). It must verify with 0 unexpected findings.

What it does:
- It refuses a workspace that did not come from an Oakcloud import: the workspace id must be named by a finished (not dry run) import record in Setup, or by a real import report in scripts/migration/reports/. The one override is for a workspace whose import record was deleted: `--confirm-workspace-id <the workspace's id>`. It is accepted only when the id has the UUID shape of an Oakcloud tenant id (an imported workspace's id is the tenant id; native workspaces have other ids and are always refused) and it matches the workspace exactly. `--force-not-imported` exists for tests only: it is refused unless NODE_ENV is "test" and the database name in DATABASE_URL ends in _test.
- It takes the install-wide import lock and refuses while a preview or import started from Setup holds it. The command-line import (import-backup.ts) does not take that lock, so do not run both at once.
- Every row of the workspace goes in one database transaction, children before parents (the order is read from the schema each time, so new tables are included). A failure rolls everything back and leaves the workspace as it was.
- People who belonged only to this workspace are deleted. A person with a membership in another workspace is kept (only the membership here goes), and so is anyone another workspace's rows still point at.
- The stored files go after the commit: every file named by a StoredFile row, and anything else under STORAGE_PATH/<workspace id>. If the process stops between the commit and the file removal, the workspace is already gone but its folder is still on disk; delete STORAGE_PATH/<workspace id> by hand (the next import reuses a file that already exists under its key, so leaving it is also safe).
- Output is counts per table, never a value, a key, an address or a password. The Oakcloud import records (Setup) stay.

### 7b. Add questions and notes the first import skipped (repair)

Use this when the import report shows `FormField: skipped` (a question linked to a list) or `NoteTab: skipped` (a note on a contact). Importing again would overwrite everything edited in Oakportal since (section 6, "Re-importing"), and the purge (7a) deletes the workspace. This command only adds the missing rows.

1. Make a database backup first (step 3). Make sure no command-line import is running (it does not take the import lock).
   Nobody edits forms while the repair runs: a question added in the builder then can end up with the same position as another.
2. Preview, which writes nothing: `npx tsx scripts/migration/repair/restore-dropped-rows.ts --backup <file.oakbackup> --workspace <slug> --dry-run`. It names each question it would add, on which form, after which question, and says whether it is required. Check the forms it lists under "check the order" and the questions it will not add.
3. The real run, once the preview looks right: the same command with `--yes`. It adds rows in one transaction and writes one audit entry. A second run adds nothing.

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

Record each unchecked item and its reason in the migration notes. Re-run the import (step 5) after a fix.

## 9. Switch-over

Only after a final import whose verification passed for every workspace and the walkthrough checklist complete.

1. Freeze Oakcloud (no writes) and note the time. Make a fresh full backup in Oakcloud (step 2) and import it (step 5); the import verifies each workspace, and the result must pass.
2. Start Oakportal in staff mode for the local network and check the sign-in works.
3. Set the client-link base URL (APP_PUBLIC_URL) and start the public process behind the firewall port forward (HTTPS).
4. Tell staff which links were re-issued: document requests and signing links are copied with new tokens, and nothing is re-sent automatically.
5. Password hashes: bcrypt hashes carry over. Argon2id hashes do not verify until decision D-01 in docs/migration/MAPPING.md is settled; affected users use a password reset.
6. Set up SMTP in Setup > Connectors (until then mail goes to the local outbox). Set up any connector the migrator did not copy.
7. Keep the Oakcloud database, the downloaded .oakbackup files and the Oakportal database backup offline for the agreed retention period. Do not delete them during switch-over.
8. Review the recycle bin within 30 days: Setup > Recycle bin lists every migrated row that Oakcloud had soft-deleted (the migration report lists the count per table and the original Oakcloud deletion dates). Restore what staff still need; the nightly bin purge permanently deletes the rest 30 days after the migration run, together with its stored files. Put the date in the migration notes. A re-run of the migrator keeps the original bin time of rows already in the bin.
9. Record the import report name and the walkthrough checklist in the migration notes.
