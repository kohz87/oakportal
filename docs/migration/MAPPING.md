# Oakcloud to Oakportal data mapping

Status: draft for review. Written from the Oakcloud schema (`/home/raven/oaktree/oakcloud/prisma/schema.prisma`, 158 models, 155 enums) and the Oakportal schema (`prisma/schema/*.prisma`, 120 models). Built against made-up fixture data only. Not yet run against real data.

Read this with [README.md](README.md) (index), the column files [columns-01.md](columns-01.md) to [columns-08.md](columns-08.md) (every column of every migrated model), and [dropped.md](dropped.md) (every table and field not carried over, with the reason).

Deviations already recorded in `/home/raven/oaktree/oakportal/DECISIONS.md` are applied as written: tenantId to workspaceId, money in cents, ID numbers encrypted with last-4 and hash, date-only columns, snake_case table names dropped, Oakcloud uuid ids kept, enum values kept, the "Migrated from Oakcloud" proof-note prefix, and the generation-key mapping. Items with no recorded decision are listed in section 4 as open decisions (D-xx).

## 1. Transform codes

| Code | Meaning |
|---|---|
| T1 | Copy. Same name and type (or enum values identical), value unchanged. "copy (Decimal kept)" means the Decimal stays Decimal. |
| T2 | Workspace. `tenantId` becomes `workspaceId`, set to the target workspace id (rule R1). |
| T3 | Cents. Decimal money to BigInt minor units: round-half-up(amount x 100). Currency is kept beside it (rule R5). |
| T4 | ID number. Plain text in Oakcloud becomes `idNumberEncrypted`, `idNumberPrefix`, `idNumberLast4`, `idNumberHash` (rule R6). |
| T5 | Date-only. Stored as UTC midnight of the Singapore calendar day (rule R7). |
| T6 | File. A storage path becomes a `StoredFile` row and the bytes are copied (rule R9). |
| T7 | Enum map. Values are mapped explicitly, as listed in the row. |
| T8 | Int to BigInt (share counts). No precision lost. |
| T10 | Secret or hash. Ciphertext re-encrypted, or a hash recomputed, from the copied source (rule R10). |
| drop | No Oakportal column. The reason follows. Dropped fields are also listed in [dropped.md](dropped.md). |

## 2. Global rules

- **R1 Scope.** Every Oakcloud workspace (tenant) in the backup is migrated into one Oakportal workspace each, one after the other, each with its own context. The target workspace id is the Oakcloud tenant id (D-02), so every foreign key carries over without rewriting. A workspace is found by its slug, or by that id when the slug was changed after an earlier import. Within one workspace, rows of other tenants are skipped. Global rows follow R13. Users are matched by email in each workspace run, so a user who is already there is kept.
- **R2 Source safety.** Real Oakcloud data comes only from an Oakcloud full backup (`.oakbackup`), opened read only: it is extracted to a staging folder that is always removed, and no connection to an Oakcloud database exists. The migrator can open a database connection to one source only: the made-up fixture, `oakcloud_fixture` on 127.0.0.1 or localhost, port 5434 (an allow-list of one in `source-url-guard.ts`; there is no override and no `MIGRATION_ALLOW_REAL_SOURCE`). Every fixture read runs in `SET TRANSACTION READ ONLY`. A backup is read through the same `SourcePort` the fixture uses. The column types of a backup come from a map generated from Oakcloud's Prisma schema (`scripts/migration/column-map/generate-column-map.ts`) together with the list of Oakcloud migrations it was generated for. A backup that lists a migration not on that list is refused, by name, as a blocker; a listed migration the backup lacks is a warning. No URL, key, password or secret is printed or written to a report.
- **R3 Ids.** Oakcloud ids (uuid strings) are kept as they are, and foreign-key columns keep their values. Child rows take `workspaceId` from their parent. New rows (for example `StoredFile`, `Membership`, `RolePermission`) get new cuid ids.
- **R4 Tenancy.** `tenantId` becomes `workspaceId` (T2). Rows that belong to another tenant are skipped.
- **R5 Money.** Money fields listed in the column files (for example `Company.paidUpCapitalAmount`, `ServiceAgreementFeeLine.amount`, `BillingOccurrence.baseAmount`) become `...Cents` BigInt (T3). Amounts with more than two decimal places are reported, then rounded half-up. Rates (`ExchangeRate` rate and inverseRate, Decimal(18,8)), quantities (`BillingOccurrence.quantity`), `ShareCapital.parValue` (a price per share) and `CompanyShareholder.percentageHeld` stay Decimal. `numberOfShares` moves from Int to BigInt (T8).
- **R6 ID numbers (T4).** Oakcloud stores `identificationNumber` in plain text on `Contact`, `CompanyOfficer` and `CompanyShareholder`. The migrator normalises it as Oakportal does (`normalizeIdNumber`: Unicode NFKC, uppercase, spaces and dashes removed), then writes:
  - `idNumberEncrypted`: AES-256-GCM, v1 layout, with the target `ENCRYPTION_KEY` (`encryptIdNumber`);
  - `idNumberPrefix`: first character, only if the normalised value has 9 or more characters;
  - `idNumberLast4`: last four characters, only if 9 or more characters;
  - `idNumberHash`: HMAC-SHA256 with the HKDF label `oakportal:id-number-hash:v1` (`hashIdNumber`).
  
  The plain value is never written. **Collisions:** Oakcloud's unique key is on the raw value, but after normalisation two contacts can share `(workspaceId, identificationType, idNumberHash)`, which is a unique index in Oakportal. The first row (by `createdAt`, then `id`) keeps the number. The second is copied with its ID-number fields empty, and both are listed in the collisions report. The run never stops on a collision. Officer and shareholder rows have no unique key and are copied with their normalised values.
- **R7 Dates (T5).** Oakcloud's `@db.Date` columns hold a calendar day and are copied as UTC midnight of that day. `Company.incorporationDate` is a DateTime in Oakcloud and `@db.Date` in Oakportal. The migrator takes the instant, converts it to the Asia/Singapore calendar day, and writes that day at UTC midnight (the `dayKeyToDbDate` rule). Other DateTime columns keep their instants.
- **R8 Enums.** Enums with identical values are copied as text. The differences are listed in section 5. An enum value that Oakportal does not know stops that row, and the row is reported. Enums that Oakportal does not have at all are stored as text or dropped with their model.
- **R9 Files (T6).** Every Oakcloud storage path becomes one `StoredFile` row per distinct source path: new cuid id, new `storageKey` from `buildStorageKey`, `name` from the original file name, `mimeType` and `sizeBytes` read from the bytes, `sha256` computed from the copied bytes, `provider` "local", and the target `workspaceId`. Source paths: `Document.storageKey`, `DocumentPage.storageKey`, `DocumentDerivedFile.storageKey`, `FormUpload.storageKey`, `EsigningEnvelopeDocument.storagePath` and `signedStoragePath`, `EsigningIssuedArtifact.storagePath`, `EsigningDocumentFieldValue.signatureStoragePath`, and local letterhead image URLs. Bytes are copied through the Oakportal storage interface. Oakcloud's storage is local (`STORAGE_LOCAL_PATH`, default `./uploads`) or S3 (`STORAGE_PROVIDER=s3`), so the source side is read from the backup's `files/<key>` entries (the fixture reads its uploads folder). A missing source file is reported, its reference is left null, and the run continues. The mapping from source path to `StoredFile` id is kept in the run report, so re-runs reuse it. Oakcloud hashes files with BLAKE3 (`src/lib/file-hash.ts`). Oakportal uses SHA-256, so the SHA-256 is recomputed, and the BLAKE3 value is kept in `sourceDigests` where the model has that field.
- **R10 Secrets and tokens (T10).** Oakcloud encrypts with AES-256-GCM, key = SHA-256 of `ENCRYPTION_KEY`, layout `iv:tag:data` in hex (`src/lib/encryption.ts`). Oakportal uses the 64-hex-character key directly, layout `v1:iv:tag:data` in base64 (`src/lib/crypto`). In a backup, Oakcloud has already unlocked each connector secret inside the password-locked archive (stored as `oakcloud-plain:<text>`), so it is read in memory and re-encrypted with the target key; no source key is needed. Only the made-up fixture database still holds Oakcloud ciphertext, which the fixture's own made-up key opens. This applies to connector `credentials` and `settings`. **As built:** Oakcloud's IV is 16 bytes (`ENCRYPTION_IV_LENGTH`), not 12, and the key is the SHA-256 of the UTF-8 key text (not hex-decoded). A secret that is locked in the backup (Oakcloud could not unlock it) skips its connector with a reason in the report. Only AI connectors (OpenRouter, Anthropic, OpenAI) and SharePoint connectors are carried: the decrypted credentials are reshaped into the settings Oakportal stores for that type and checked with Oakportal's own connector schema before they are encrypted (an AI connector needs a default model: `settings.defaultModel`, else the first enabled model). Google, Mistral and OneDrive connectors, shared connectors with no workspace and deleted connectors are not carried. Error text never holds a value or a key (`transform/decrypt-source-secret.ts`, `reencrypt-source-secret.ts`). Oakcloud stores only hashes for signing and form links, so no link ciphertext can move: where a hash is not carried, the link is re-issued. Token hashes are copied only if Oakcloud uses SHA-256 for them, which must be checked with a fixture before the run. If it does not, the affected links are re-issued and staff re-copy them. Keys are never logged.
- **R11 Passwords (D-01).** Oakcloud verifies bcrypt (`$2a$`, `$2b$`) and Argon2id (`$argon2id$<salt>$<hash>`, parameters in `ARGON2_CONFIG`). Oakportal verifies bcryptjs only (`src/lib/auth/verify-password.ts`). bcrypt hashes carry over unchanged. Argon2id hashes will not verify until Oakportal can verify them. Sessions are not migrated, so everyone signs in again. In-flight reset tokens are dropped.
- **R12 Users and memberships.** `User` rows are merged by lower-cased email across tenants. `name` is `firstName + ' ' + lastName`. Each `(user, workspace)` becomes one `Membership`, with the Oakcloud role matched by name to Oakportal's seeded roles (Admin, Manager, Staff, Auditor, Data Entry Clerk, Document Manager and Report Viewer, from `prisma/seed-data/roles.ts`). Seeded roles keep the Oakportal grants. Custom roles get translated grants (Oakcloud resources and actions to Oakportal's five actions, sign-off needed). **As built:** a role is custom when it is not a system role and not named like a seeded role; only custom roles are written, and a seeded role never gets a grant write. Resources map as: tenant to workspace, user to users, role to roles, company, officer and shareholder to companies, contact to contacts, document to vault and generation, esigning to esigning, audit_log to audit, connector to connectors, chart_of_accounts to coa. `contract` and any unknown resource or action is dropped and listed as a warning, never widened. Duplicates (manage overlaps read) are written once. See `modules/identity/grant-translation.ts`. Oakcloud's `export` maps to READ, `import` to CREATE, and `manage` to all four.
- **R13 Global rows (COPY-PER-WS).** `ExchangeRate` rows and `ChartOfAccount` system rows with `tenant_id` NULL are copied into the target workspace, keeping their ids. System accounts are deduplicated by code. This is the rule recorded in DECISIONS.md (27 Nov, Phase 4).
- **R14 Billing keys.** Oakportal's billing unique key is `(workspaceId, feeLineId, billingPeriodKey, scheduleEntryKey, generationKey)`. The migrator maps Oakcloud keys so that migrated rows match the keys the generator writes, and nothing is duplicated:
  - prepaid rows: `generationKey` `billing-v1-<hash>` becomes `schedule-<feeLineId>` (Oakportal's `SCHEDULE_GENERATION_PREFIX` plus the kept fee-line id); `scheduleEntryKey` `default` becomes `""` (`PREPAID_SCHEDULE_ENTRY_KEY`);
  - postpaid rows: `postpaid-<feeLineId>` and `postpaid` are the same in both codebases and are copied verbatim;
  - `billingPeriodKey` is copied verbatim. The formats match for MONTHLY, QUARTERLY, SEMI_ANNUALLY, ANNUALLY and ONE_TIME. CUSTOM (`YYYY-MM+nM`) must be checked with a fixture before the run.
  
  Rows whose keys match none of these are reported. The fee-line ids are kept, so the mapping does not depend on re-hashing.
- **R15 Deadline completion notes.** A `DeadlineOccurrence` with `completedAt` set has its `notes` written to `closedProofNote` as `Migrated from Oakcloud: <notes>`, as recorded in DECISIONS.md (27 Nov, Phase 2). `closedProofFileId` stays null because Oakcloud has no proof file. Open rows keep `notes`.
- **R16 E-signing artifacts.** Signed PDF copies (`EsigningEnvelopeDocument.signedStoragePath`) become `EsigningIssuedArtifact` rows of kind SIGNED_DOCUMENT. Certificates are CERTIFICATE. Oakcloud's `EsigningIssuedArtifactKind` values are the same as Oakportal's. **As built:** Oakcloud already stores SIGNED_DOCUMENT and CERTIFICATE artifacts, and those are copied as they are. A derived SIGNED_DOCUMENT row (deterministic id, version = the envelope's `currentArtifactVersion` or 1) is added only for an envelope document that has a `signedStoragePath` and no SIGNED_DOCUMENT artifact of its own. An envelope document that came from a generated document keeps only `generatedDocumentId` (Oakportal allows exactly one source); its PDFs are the artifacts. `certificateId` is kept, so certificate links still work.
- **R17 Audit.** `AuditLog` rows are copied in time order with their original ids. `actorType` is PERSON when `userId` is set, else SYSTEM. `actorName` comes from `User.name`, or the stored name for system rows such as "Failed sign-in". `channel`: MANUAL to PORTAL, API to MCP, SYSTEM to SYSTEM, BIZFILE_UPLOAD to PORTAL. `summary` is built from `entityName`, `action` and `reason`. `changes` is split into `before` and `after`. Oakcloud context with no column (`companyId`, `metadata`, `userAgent`, `requestId`, `sessionId`) is kept under `after.migrated`. Oakportal's AuditLog is append-only, so the migrator writes through the sanctioned migration path (D-14 decides how much history to copy).
- **R18 Soft-deleted rows.** Rows with `deletedAt` are copied when the Oakportal model has `deletedAt` (for example Company, Contact, Document), and skipped otherwise (Connector, ProcessingDocument). A skipped parent's children are also skipped, and the report lists them. The copied row gets `deletedAt` = the migration run time, not its Oakcloud time, so staff get the full 30 days in the recycle bin before the nightly purge (otherwise every row deleted more than 30 days before cut-over would be hard-deleted on the first night, with its stored files). The original Oakcloud deletion time is kept in the migration report (JSON and Markdown): per table, the number of rows put in the bin and the earliest and latest original time. A re-run does not move the time of a row that is already in the bin, and does not restore a row staff restored only if its target deletedAt is empty (it would be put back; restore after the last run). Verify ignores deletedAt and reports how many matched rows are in the bin. The runbook has a step to review the bin within 30 days.
- **R19 Sessions, tokens and queues.** Sessions, password-reset tokens and auth attempts are not migrated. Job queues, leases and locks (`claim*`, `lease*`, `lock*`, `attempt*`, `nextRetryAt`) are reset or dropped. `IdempotencyRecord` is dropped.
- **R20 Order and re-runs.** Steps run in the step order in the table in section 3, parents first, each step in its own transaction batch. Every write is an upsert by id, so a re-run changes nothing that is already there. Each run writes a JSON and a Markdown report: counts per model, skipped rows with reasons, ID collisions, missing files, unknown enum values, rounding, and billing keys that matched no rule.
- **R22 History only.** Work that was unfinished in Oakcloud must never run again in Oakportal. E-signing email deliveries and SharePoint filings in PENDING, PROCESSING or FAILED_RETRYABLE become FAILED_PERMANENT with a note, with claim, lease and token fields cleared. On every migrated envelope the PDF run and auto-filing claims are cleared, unfinished states are reset, and reminders are switched off (`reminderStartDays` and `reminderFrequencyDays` become null), because Oakportal's reminder job mails any open envelope that has a frequency. A generation batch item that was GENERATING becomes FAILED with its claim cleared. Request tokens follow D-10.
- **R23 Connector scope.** Oakcloud's `Connector` and `ConnectorUsageLog` carry `workspaceId`, not `tenantId`. The source map names `tenantId` as that column so only the chosen tenant's rows are read. Connector model configs and filings follow their connector (a row whose connector was not carried is skipped as "parent not migrated"). `WorkspaceLetterhead` images are copied only when the address is a file Oakcloud stored itself (`/api/storage/<key>` or a plain key); an external address is left out and reported. Only the latest extraction of each vault document is carried (`DocumentExtraction`). Document comment replies are linked to their parent in a second pass.
- **R24 All-scope child rows need a parent.** A table read without a tenant filter (scope "all": note tabs, company addresses and so on) keeps a row only when at least one parent key resolved to a row of this workspace. A row whose parent keys are all empty is skipped as "no parent in this tenant", so another tenant's orphan rows cannot be copied. Tables with no parent key at all (the ACRA registry) are not affected.
- **R25 JSON kept as imported.** JSON columns (AuditLog.after, DocumentExtraction.extractedFields, Document.extractedData, FormSubmission.answers and the rest) are copied unchanged, ID numbers included; the app masks NRIC/FIN-shaped strings when it shows them (decision: the app masks on display). Verify reports never print text, date or JSON values (only a length and a tag), and give one informational count per table of JSON values that hold an ID number.- **R26 Memberships on re-runs.** A membership is created on the first run only. A re-run leaves an existing membership as it is, so a role an Admin changed after cut-over is not reset to the Oakcloud role.
- **R21 Verification status.** Tested only against the made-up fixture `oakcloud_fixture` (127.0.0.1:5434, Oakportal's own container). Not run against Oakcloud's data. Nothing in this document has been checked against real data.

## 3. Migration steps and models

Steps are the migrator's dependency order (parents before children). "skip" means the model is not migrated. The Detail column names the file with the column-by-column mapping.

| Step | Oakcloud model | Oakcloud table | Treatment | Oakportal target | Detail |
|---|---|---|---|---|---|
| 1 | Workspace | `tenants` | COPY | Workspace | [columns-01.md](columns-01.md) |
| 2 | Role | `roles` | COPY | Role | [columns-01.md](columns-01.md) |
| — | Permission | `permissions` | DROP | — | [dropped.md](dropped.md) |
| 3 | RolePermission | `role_permissions` | DERIVE | RolePermission | [columns-01.md](columns-01.md) |
| 4 | User | `users` | MERGE | User | [columns-01.md](columns-01.md) |
| 5 | UserRoleAssignment | `user_role_assignments` | RENAME | Membership | [columns-01.md](columns-01.md) |
| — | UserPreference | `user_preferences` | DROP | — | [dropped.md](dropped.md) |
| — | PerformanceMeasurement | `performance_measurements` | DROP | — | [dropped.md](dropped.md) |
| 6 | Connector | `connectors` | COPY | Connector | [columns-01.md](columns-01.md) |
| 7 | ConnectorModelConfig | `connector_model_configs` | COPY | ConnectorModelConfig | [columns-01.md](columns-01.md) |
| — | WorkspaceConnectorAccess | `workspace_connector_access` | DROP | — | [dropped.md](dropped.md) |
| 8 | ConnectorUsageLog | `connector_usage_logs` | COPY | ConnectorUsageLog | [columns-01.md](columns-01.md) |
| — | AiConversation | `ai_conversations` | DROP | — | [dropped.md](dropped.md) |
| 9 | WorkspaceLetterhead | `tenant_letterheads` | RENAME | WorkspaceLetterhead | [columns-01.md](columns-01.md) |
| — | BackupSchedule | `backup_schedules` | DROP | — | [columns-01.md](columns-01.md) |
| — | WorkspaceBackup | `tenant_backups` | DROP | — | [dropped.md](dropped.md) |
| — | SystemBackup | `system_backups` | DROP | — | [dropped.md](dropped.md) |
| — | BackupSettings | `backup_settings` | DROP | — | [columns-01.md](columns-01.md) |
| 12 | AuditLog | `audit_logs` | RENAME | AuditLog | [columns-01.md](columns-01.md) |
| 13 | ExchangeRate | `exchange_rates` | COPY-PER-WS | ExchangeRate | [columns-01.md](columns-01.md) |
| 14 | Company | `companies` | COPY | Company | [columns-01.md](columns-01.md) |
| 15 | CompanyFormerName | `company_former_names` | COPY | CompanyFormerName | [columns-02.md](columns-02.md) |
| 16 | CompanyAddress | `company_addresses` | COPY | CompanyAddress | [columns-02.md](columns-02.md) |
| 17 | CompanySharePointFolder | `company_sharepoint_folders` | COPY | CompanySharePointFolder | [columns-02.md](columns-02.md) |
| 18 | NoteTab | `note_tabs` | COPY | NoteTab | [columns-02.md](columns-02.md) |
| 19 | Contact | `contacts` | COPY | Contact | [columns-02.md](columns-02.md) |
| 20 | CompanyContact | `company_contacts` | COPY | CompanyContact | [columns-02.md](columns-02.md) |
| 21 | ContactDetail | `contact_details` | COPY | ContactDetail | [columns-02.md](columns-02.md) |
| 22 | CompanyOfficer | `company_officers` | COPY | CompanyOfficer | [columns-02.md](columns-02.md) |
| 23 | ShareCapital | `share_capital` | COPY | ShareCapital | [columns-02.md](columns-02.md) |
| 24 | CompanyAuditor | `company_auditors` | COPY | CompanyAuditor | [columns-02.md](columns-02.md) |
| 25 | CompanyShareholder | `company_shareholders` | COPY | CompanyShareholder | [columns-02.md](columns-02.md) |
| 26 | CompanyCharge | `company_charges` | COPY | CompanyCharge | [columns-02.md](columns-02.md) |
| 27 | UserCompanyAssignment | `user_company_assignments` | COPY | UserCompanyAssignment | [columns-02.md](columns-02.md) |
| 28 | ChartOfAccount | `chart_of_accounts` | COPY-PER-WS | ChartOfAccount | [columns-02.md](columns-02.md) |
| 29 | ChartOfAccountsMapping | `chart_of_accounts_mappings` | COPY | ChartOfAccountsMapping | [columns-02.md](columns-02.md) |
| 30 | ContactDuplicateDecision | `contact_duplicate_decisions` | COPY | ContactDuplicateDecision | [columns-03.md](columns-03.md) |
| 31 | ContactMergeOperation | `contact_merge_operations` | COPY | ContactMergeOperation | [columns-03.md](columns-03.md) |
| 32 | AcraEntity | `acra_entity` | COPY | AcraEntity | [columns-03.md](columns-03.md) |
| 33 | AcraSyncState | `acra_sync_state` | COPY | AcraSyncState | [columns-03.md](columns-03.md) |
| 34 | Communication | `communications` | COPY | Communication | [columns-03.md](columns-03.md) |
| — | ContactFormSuggestionDismissal | `contact_form_suggestion_dismissals` | DROP | — | [dropped.md](dropped.md) |
| — | ClientPortalUser | `client_portal_users` | GAP | — | [dropped.md](dropped.md) |
| 35 | Document | `documents` | COPY | Document | [columns-03.md](columns-03.md) |
| 36 | DocumentTag | `document_tags` | COPY | DocumentTag | [columns-03.md](columns-03.md) |
| 37 | ProcessingDocument | `processing_documents` | COPY | ProcessingDocument | [columns-03.md](columns-03.md) |
| 38 | ProcessingDocumentTag | `processing_document_tags` | COPY | ProcessingDocumentTag | [columns-03.md](columns-03.md) |
| 39 | DocumentLink | `document_links` | COPY | DocumentLink | [columns-03.md](columns-03.md) |
| 40 | DuplicateDecision | `duplicate_decisions` | COPY | DuplicateDecision | [columns-03.md](columns-03.md) |
| 41 | DocumentPage | `document_pages` | COPY | DocumentPage | [columns-03.md](columns-03.md) |
| 42 | DocumentDerivedFile | `document_derived_files` | COPY | DocumentDerivedFile | [columns-03.md](columns-03.md) |
| 43 | DocumentStateEvent | `document_state_events` | COPY | DocumentStateEvent | [columns-03.md](columns-03.md) |
| 44 | DocumentExtraction | `document_extractions` | RENAME | DocumentExtraction | [columns-04.md](columns-04.md) |
| — | DocumentRevision | `document_revisions` | GAP | — | [dropped.md](dropped.md) |
| — | DocumentRevisionLineItem | `document_revision_line_items` | GAP | — | [dropped.md](dropped.md) |
| — | VendorAlias | `vendor_aliases` | GAP | — | [dropped.md](dropped.md) |
| — | CustomerAlias | `customer_aliases` | GAP | — | [dropped.md](dropped.md) |
| — | ProcessingAttempt | `processing_attempts` | DROP | — | [dropped.md](dropped.md) |
| — | ProcessingCheckpoint | `processing_checkpoints` | DROP | — | [dropped.md](dropped.md) |
| — | SplitPlan | `split_plans` | DROP | — | [dropped.md](dropped.md) |
| — | IdempotencyRecord | `idempotency_records` | DROP | — | [dropped.md](dropped.md) |
| — | WebhookSubscription | `webhook_subscriptions` | DROP | — | [dropped.md](dropped.md) |
| 45 | DocumentTemplate | `document_templates` | COPY | DocumentTemplate | [columns-04.md](columns-04.md) |
| 46 | DocumentTemplatePreset | `document_template_presets` | COPY | DocumentTemplatePreset | [columns-04.md](columns-04.md) |
| 47 | DocumentTemplatePresetItem | `document_template_preset_items` | COPY | DocumentTemplatePresetItem | [columns-04.md](columns-04.md) |
| 48 | TemplatePartial | `template_partials` | COPY | TemplatePartial | [columns-04.md](columns-04.md) |
| 49 | GeneratedDocument | `generated_documents` | COPY | GeneratedDocument | [columns-04.md](columns-04.md) |
| 50 | DocumentSection | `document_sections` | COPY | DocumentSection | [columns-04.md](columns-04.md) |
| 51 | DocumentComment | `document_comments` | COPY | DocumentComment | [columns-04.md](columns-04.md) |
| 52 | DocumentDraft | `document_drafts` | COPY | DocumentDraft | [columns-04.md](columns-04.md) |
| 53 | DocumentGenerationBatch | `document_generation_batches` | COPY | DocumentGenerationBatch | [columns-04.md](columns-04.md) |
| 54 | DocumentGenerationBatchItem | `document_generation_batch_items` | COPY | DocumentGenerationBatchItem | [columns-04.md](columns-04.md) |
| 55 | ServiceFamily | `service_families` | COPY | ServiceFamily | [columns-04.md](columns-04.md) |
| 56 | ServiceVariant | `service_variants` | COPY | ServiceVariant | [columns-04.md](columns-04.md) |
| 57 | ServiceVariantFeeTemplate | `service_variant_fee_templates` | COPY | ServiceVariantFeeTemplate | [columns-04.md](columns-04.md) |
| 58 | ServiceAgreement | `service_agreements` | COPY | ServiceAgreement | [columns-05.md](columns-05.md) |
| 59 | ServiceAgreementEntity | `service_agreement_entities` | COPY | ServiceAgreementEntity | [columns-05.md](columns-05.md) |
| 60 | ServiceAgreementItem | `service_agreement_items` | COPY | ServiceAgreementItem | [columns-05.md](columns-05.md) |
| 61 | ServiceAgreementItemEntity | `service_agreement_item_entities` | COPY | ServiceAgreementItemEntity | [columns-05.md](columns-05.md) |
| 62 | ServiceAgreementFeeLine | `service_agreement_fee_lines` | COPY | ServiceAgreementFeeLine | [columns-05.md](columns-05.md) |
| 63 | ClientService | `client_services` | COPY | ClientService | [columns-05.md](columns-05.md) |
| 64 | ClientServiceFeeLine | `client_service_fee_lines` | COPY | ClientServiceFeeLine | [columns-05.md](columns-05.md) |
| 65 | BillingOccurrence | `billing_occurrences` | COPY | BillingOccurrence | [columns-05.md](columns-05.md) |
| 66 | BillingCoverageIssue | `billing_coverage_issues` | COPY | BillingCoverageIssue | [columns-05.md](columns-05.md) |
| 67 | DeadlineRule | `deadline_rules` | COPY | DeadlineRule | [columns-05.md](columns-05.md) |
| 68 | DeadlineRuleVersion | `deadline_rule_versions` | COPY | DeadlineRuleVersion | [columns-05.md](columns-05.md) |
| 69 | DeadlineRuleParameterDefinition | `deadline_rule_parameter_definitions` | COPY | DeadlineRuleParameterDefinition | [columns-05.md](columns-05.md) |
| 70 | DeadlineMilestoneTemplate | `deadline_milestone_templates` | COPY | DeadlineMilestoneTemplate | [columns-05.md](columns-05.md) |
| 71 | ServiceVariantDeadlineRule | `service_variant_deadline_rules` | COPY | ServiceVariantDeadlineRule | [columns-05.md](columns-05.md) |
| 72 | ClientServiceDeadlineRule | `client_service_deadline_rules` | COPY | ClientServiceDeadlineRule | [columns-06.md](columns-06.md) |
| 73 | BusinessCalendar | `business_calendars` | COPY | BusinessCalendar | [columns-06.md](columns-06.md) |
| 74 | BusinessHoliday | `business_holidays` | COPY | BusinessHoliday | [columns-06.md](columns-06.md) |
| — | PublicHolidaySourceRecord | `public_holiday_source_records` | DROP | — | [dropped.md](dropped.md) |
| — | PublicHolidaySyncState | `public_holiday_sync_state` | DROP | — | [dropped.md](dropped.md) |
| 75 | ServiceCycle | `service_cycles` | COPY | ServiceCycle | [columns-06.md](columns-06.md) |
| 76 | DeadlineOccurrence | `deadline_occurrences` | COPY | DeadlineOccurrence | [columns-06.md](columns-06.md) |
| 77 | CompanyFinancialPeriod | `company_financial_periods` | COPY | CompanyFinancialPeriod | [columns-06.md](columns-06.md) |
| — | CompanyMonitoringCoverage | `company_monitoring_coverages` | GAP | — | [dropped.md](dropped.md) |
| — | ClientServiceObligationScope | `client_service_obligation_scopes` | GAP | — | [dropped.md](dropped.md) |
| — | DeadlineOccurrenceCoverageLink | `deadline_occurrence_coverage_links` | GAP | — | [dropped.md](dropped.md) |
| — | DeadlineResponsibilityChange | `deadline_responsibility_changes` | GAP | — | [dropped.md](dropped.md) |
| — | CompanyComplianceIssue | `company_compliance_issues` | GAP | — | [dropped.md](dropped.md) |
| — | ServiceScheduleReconciliationRequest | `service_schedule_reconciliation_requests` | DROP | — | [dropped.md](dropped.md) |
| 78 | EsigningEnvelope | `esigning_envelopes` | COPY | EsigningEnvelope | [columns-06.md](columns-06.md) |
| 79 | EsigningEnvelopeDocument | `esigning_envelope_documents` | COPY | EsigningEnvelopeDocument | [columns-06.md](columns-06.md) |
| 80 | EsigningEnvelopeRecipient | `esigning_envelope_recipients` | COPY | EsigningEnvelopeRecipient | [columns-06.md](columns-06.md) |
| 81 | EsigningDocumentFieldDefinition | `esigning_document_field_definitions` | COPY | EsigningDocumentFieldDefinition | [columns-06.md](columns-06.md) |
| 82 | EsigningDocumentFieldValue | `esigning_document_field_values` | COPY | EsigningDocumentFieldValue | [columns-06.md](columns-06.md) |
| 83 | EsigningEnvelopeEvent | `esigning_envelope_events` | COPY | EsigningEnvelopeEvent | [columns-06.md](columns-06.md) |
| 84 | EsigningIssuedArtifact | `esigning_issued_artifacts` | COPY | EsigningIssuedArtifact | [columns-07.md](columns-07.md) |
| 85 | EsigningSharePointFiling | `esigning_sharepoint_filings` | COPY | EsigningSharePointFiling | [columns-07.md](columns-07.md) |
| 86 | EsigningEmailDelivery | `esigning_email_deliveries` | COPY | EsigningEmailDelivery | [columns-07.md](columns-07.md) |
| 87 | EsigningEmailDeliveryAttempt | `esigning_email_delivery_attempts` | COPY | EsigningEmailDeliveryAttempt | [columns-07.md](columns-07.md) |
| 88 | TaskPipeline | `task_pipelines` | COPY | TaskPipeline | [columns-07.md](columns-07.md) |
| 89 | TaskPipelineVersion | `task_pipeline_versions` | COPY | TaskPipelineVersion | [columns-07.md](columns-07.md) |
| 90 | TaskPipelineStage | `task_pipeline_stages` | COPY | TaskPipelineStage | [columns-07.md](columns-07.md) |
| 91 | Task | `tasks` | COPY | Task | [columns-07.md](columns-07.md) |
| 92 | TaskStage | `task_stages` | COPY | TaskStage | [columns-07.md](columns-07.md) |
| 93 | TaskStageChecklistItem | `task_stage_checklist_items` | COPY | TaskStageChecklistItem | [columns-07.md](columns-07.md) |
| 94 | TaskStageOutcome | `task_stage_outcomes` | COPY | TaskStageOutcome | [columns-07.md](columns-07.md) |
| — | TaskEsigningPreparation | `task_esigning_preparations` | DROP | — | [dropped.md](dropped.md) |
| — | TaskCompanyRecoveryContext | `task_company_recovery_contexts` | DROP | — | [dropped.md](dropped.md) |
| 95 | Form | `forms` | COPY | Form | [columns-07.md](columns-07.md) |
| 96 | FormField | `form_fields` | COPY | FormField | [columns-07.md](columns-07.md) |
| 97 | FormOptionPreset | `form_option_presets` | COPY | FormOptionPreset | [columns-07.md](columns-07.md) |
| 98 | FormUrlHealth | `form_url_health` | COPY | FormUrlHealth | [columns-07.md](columns-07.md) |
| 99 | FormSubmission | `form_submissions` | COPY | FormSubmission | [columns-08.md](columns-08.md) |
| — | FormDraft | `form_drafts` | DROP | — | [columns-08.md](columns-08.md) |
| 101 | FormUpload | `form_uploads` | COPY | FormUpload | [columns-08.md](columns-08.md) |
| — | ContactFormLink | `contact_form_links` | DROP | — | [columns-08.md](columns-08.md) |
| 103 | ClientRequest | `client_requests` | COPY | ClientRequest | [columns-08.md](columns-08.md) |
| — | SentrowebCheckRun | `sentroweb_check_runs` | GAP | — | [dropped.md](dropped.md) |
| — | SentrowebCheckResult | `sentroweb_check_results` | GAP | — | [dropped.md](dropped.md) |
| — | BankAccount | `bank_accounts` | GAP | — | [dropped.md](dropped.md) |
| — | BankTransaction | `bank_transactions` | GAP | — | [dropped.md](dropped.md) |
| — | MatchGroup | `match_groups` | GAP | — | [dropped.md](dropped.md) |
| — | MatchGroupItem | `match_group_items` | GAP | — | [dropped.md](dropped.md) |
| — | ReconciliationPeriod | `reconciliation_periods` | GAP | — | [dropped.md](dropped.md) |
| — | AccountingIntegration | `accounting_integrations` | DROP | — | [dropped.md](dropped.md) |
| — | ExternalPosting | `external_postings` | GAP | — | [dropped.md](dropped.md) |
| — | FieldMapping | `field_mappings` | GAP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantConversation | `business_assistant_conversations` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantMessage | `business_assistant_messages` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantRun | `business_assistant_runs` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantRunItem | `business_assistant_run_items` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantRunStep | `business_assistant_run_steps` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantProposal | `business_assistant_proposals` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantApproval | `business_assistant_approvals` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantReview | `business_assistant_reviews` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantFeedback | `business_assistant_feedback` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantMemory | `business_assistant_memories` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantLearningChange | `business_assistant_learning_changes` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantLearningActiveTarget | `business_assistant_learning_targets` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantActionRequest | `business_assistant_action_requests` | DROP | — | [dropped.md](dropped.md) |
| — | BusinessAssistantCapacitySlot | `business_assistant_capacity_slots` | DROP | — | [dropped.md](dropped.md) |
| — | BizFileOperationReceipt | `bizfile_operation_receipts` | DROP | — | [dropped.md](dropped.md) |
| — | BizFileOperationEvidence | `bizfile_operation_evidence` | DROP | — | [dropped.md](dropped.md) |
| — | BizFileOperationEffectIntent | `bizfile_operation_effect_intents` | DROP | — | [dropped.md](dropped.md) |

Treatments: COPY (same meaning in Oakportal), RENAME (new name), MERGE (combined with another row), DERIVE (new rows built from other tables), COPY-PER-WS (global rows copied into the workspace), DROP (not migrated, reason in [dropped.md](dropped.md)), GAP (business data with no Oakportal model yet; open decision, see section 4).

## 4. Open decisions

Each needs a yes or no (or a choice) before the Phase 7 run on the demo machine. Recommended defaults are marked.

| ID | Question | Default in this mapping |
|---|---|---|
| D-01 | Argon2id password hashes. Add Argon2id verification to Oakportal before the run (recommended), or set all Argon2id users to a forced password reset? | Not decided. Argon2id users cannot sign in until D-01 is settled. |
| D-02 | Reuse the Oakcloud tenant id as the Oakportal `Workspace.id` (recommended, no foreign-key rewrites), or generate new ids and map them? | Reuse the tenant id. |
| D-03 | Split containers: container rows (`isContainer`, `pageFrom`, `pageTo`, `rootDocumentId`) and `SplitPlan` are not ported. Migrate child documents only where they have their own `Document` row? | Yes, as stated. |
| D-04 | Backups: Oakcloud backup archives and rows (`WorkspaceBackup`, `SystemBackup`) are not migrated. Keep the Oakcloud archives outside Oakportal? | Not migrated. |
| D-05 | Monitoring coverage, obligation scopes, coverage links, responsibility changes, compliance issues (GAP) and Sentroweb screening history (GAP): migrate in Phase 5 or copy now? | Not migrated; archived in Oakcloud. |
| D-06 | Client portal accounts (`ClientPortalUser`, GAP): no client accounts in Oakportal. Users are re-invited through request links? | Not migrated. |
| D-07 | Bookkeeping revisions and line items, vendor and customer aliases, bank accounts, transactions, match groups, reconciliation periods, external postings, field mappings (GAP): Phase 4 scope excludes them. | Not migrated until an accounting phase. |
| D-08 | Outbound webhooks (`WebhookSubscription`): not ported. | Not migrated. |
| D-09 | Chart-of-account codes deleted and later reused in Oakcloud: which row wins? (Open in DECISIONS.md, Phase 7.) | Not decided. |
| D-10 | Client requests and personal contact links: Oakcloud has no request items and no request or personal-link tokens. Requests are copied without `DocumentRequestItem` rows, and new tokens are generated, so no existing link works and none is re-sent. Confirm. | Copy without items; new token; links not sent. |
| D-11 | Business Assistant memories and learning state: not carried over unreviewed, because Score (Phase 8) owns learning. Confirm. | Not migrated. |
| D-12 | BizFile operation receipts, evidence and effects: not migrated. The intake inbox replaces BizFile writes. Confirm. | Not migrated. |
| D-13 | `UserRoleAssignment.companyId` (company-scoped roles): Oakportal has none. Grant the role workspace-wide, or drop the scope? The count on real data is unknown. | Dropped and reported. |
| D-14 | AuditLog history: copy everything, or only the last N years? | Copy everything. |
| D-15 | Users with several Oakcloud roles: keep the highest role. Confirm the order, which runs from Admin (highest) to Report Viewer (lowest) with Data Entry Clerk and Document Manager in between. | Highest role kept. |
| D-16 | Page images (`DocumentPage.storageKey`): copy the bytes, or leave `imageFileId` null and re-render with pdfjs? | Copy the bytes. |

## 5. Enum differences

Enums with the same name in both schemas but different values:

- `WorkspaceStatus`: Oakcloud adds PENDING_SETUP and DEACTIVATED. Map PENDING_SETUP to ACTIVE and DEACTIVATED to SUSPENDED (T7).
- `ConnectorType`: Oakcloud has AI_PROVIDER, Oakportal has AI. Map AI_PROVIDER to AI (T7). Oakportal also adds SMTP, SHAREPOINT, MAS_RATES, ACRA, SCREENING and ACCOUNTING, which need no mapping.
- `DocumentGenerationBatchStatus`: Oakportal adds FAILED. No mapping needed.
- `EsigningEnvelopeEventAction`: Oakportal adds ACCESS_CODE_SENT and ACCESS_CODE_LOCKED. No mapping needed.
- `CommunicationChannel`: Oakportal adds CALL, MEETING and NOTE. No mapping needed.

Enums that Oakportal does not have (stored as text, or dropped with their model): ScheduleReconciliationScopeType, ScheduleReconciliationStatus, MonitoringCoverageSource, MonitoringCoverageStatus, ObligationScopeConfirmation, CoverageLinkReason, CompanyComplianceIssueType, TaskEsigningPreparationStatus, AuditAction, ChangeSource, ConnectorProvider, ExtractionType, RevisionType, RevisionStatus, ValidationStatus, RevisionPostingStatus, RevisionReconciliationStatus, ProcessingStep, AttemptStatus, SplitMethod, CheckpointStatus, BankTransactionType, ReconciliationStatus, MatchType, MatchMethod, MatchGroupStatus, PeriodStatus, PostingStatus, BusinessAssistantConversationStatus, BusinessAssistantMessageRole, BusinessAssistantMessageType, BusinessAssistantMessageStatus, BusinessAssistantRunStatus, BusinessAssistantItemState, BusinessAssistantExecutionOutcome, BusinessAssistantReviewOutcome, BusinessAssistantEffectStatus, BusinessAssistantStage, BusinessAssistantAttemptStatus, BusinessAssistantProposalStatus, BusinessAssistantApprovalDecision, BusinessAssistantReviewVerdict, BusinessAssistantConformance, BusinessAssistantSourceAlignment, BusinessAssistantFeedbackTarget, BusinessAssistantFeedbackEvent, BusinessAssistantAdjudicationStatus, BusinessAssistantMemoryScope, BusinessAssistantMemoryRisk, BusinessAssistantMemoryState, BusinessAssistantLearningTarget, BusinessAssistantLearningState, BusinessAssistantActionKind, BusinessAssistantActionStatus, BizFileOperationMode, BizFileOperationStatus, BizFileOperationEffectStatus, BizFileOperationEvidenceKind, BizFileOperationEffectState, SentrowebCheckRunStatus, SentrowebCheckOverallResult, SentrowebEntityKind, SentrowebSearchType, SentrowebResultStatus. `AuditAction` and `ChangeSource` are not in Oakportal either. The audit rule (R17) covers them.
