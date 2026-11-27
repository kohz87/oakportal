# Oakcloud to Oakportal migration mapping

Index for the Phase 7 mapping. Draft for review, built against made-up fixture data only (see MAPPING.md, R21).

## Files

- [MAPPING.md](MAPPING.md): the rules (R1 to R21), transform codes, the migration steps for all 158 Oakcloud models in dependency order, open decisions (D-01 to D-16), and enum differences. Start here.
- [columns-01.md](columns-01.md) to [columns-08.md](columns-08.md): every column of every migrated model, with its Oakportal field and transform, in step order.
- [RUNBOOK.md](RUNBOOK.md): the step-by-step import from an Oakcloud backup, verify, the staff walkthrough and the switch-over.
- [dropped.md](dropped.md): every model and field that is not carried over, with the reason, and the Oakportal models that have no Oakcloud source.

## Counts (158 Oakcloud models)

- Migrated: 99 (COPY 91, RENAME 4, DERIVE 1, MERGE 1, COPY-PER-WS 2).
- GAP (business data with no Oakportal model yet, decision needed): 19.
- DROP (not migrated): 40 (BackupSchedule, BackupSettings, FormDraft and ContactFormLink added to the list, see MAPPING.md R22 and dropped.md).

## Before the Phase 7 run

1. Settle the open decisions in MAPPING.md section 4, D-01 (Argon2id) first.
2. Check the three fixture-only checks in MAPPING.md: SHA-256 use for token hashes (R10), CUSTOM billing period keys (R14), and the Oakcloud file layout for both local and S3 storage (R9).
3. Real data comes in through an Oakcloud backup file (see [RUNBOOK.md](RUNBOOK.md)); there is no connection to an Oakcloud database. Never put a real key, password or backup in this folder.
4. After a new Oakcloud migration, regenerate the column map and the known-migrations list: `npx tsx scripts/migration/column-map/generate-column-map.ts <path to Oakcloud's prisma folder>`, then review the diff (an import refuses a backup that lists a migration not in the list).
