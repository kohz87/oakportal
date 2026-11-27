# Migration column mapping, part 1 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: Workspace, Role, RolePermission, User, UserRoleAssignment, Connector, ConnectorModelConfig, ConnectorUsageLog, WorkspaceLetterhead, BackupSchedule, BackupSettings, AuditLog, ExchangeRate, Company.

### Step 1. Workspace → Workspace

Oakcloud table `tenants`. Treatment: **COPY**. Only the chosen source tenant is migrated. Status PENDING_SETUP->ACTIVE, DEACTIVATED->SUSPENDED. Plan limits, contact fields, logo and colour are dropped. firmAddress/firmUen are left blank for entry in Setup.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| name | String | name | T1 copy |
| slug | String | slug | T1 copy |
| status | WorkspaceStatus | status | T7 enum map: PENDING_SETUP->ACTIVE, DEACTIVATED->SUSPENDED |
| contactEmail | String? | — | drop: no Oakportal column (contact details are kept in Setup) |
| contactPhone | String? | — | drop: no Oakportal column |
| settings | Json? | — | drop: Oakcloud-specific JSON settings |
| maxUsers | Int | — | drop: plan limits do not exist in Oakportal |
| maxCompanies | Int | — | drop: plan limits do not exist in Oakportal |
| maxStorageMb | Int | — | drop: plan limits do not exist in Oakportal |
| logoUrl | String? | WorkspaceLetterhead.logoFileId | T6 if a local file; otherwise drop and report |
| primaryColor | String? | — | drop: Oakportal uses the fixed token palette |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | — | drop: a deleted tenant is not migrated |
| deletedReason | String? | — | drop |
| activatedAt | DateTime? | — | drop: no Oakportal column |
| suspendedAt | DateTime? | — | drop: no Oakportal column |
| suspendReason | String? | — | drop: no Oakportal column |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `firmAddress`, `firmUen`.

### Step 2. Role → Role

Oakcloud table `roles`. Treatment: **COPY**. Matched by name to the Oakportal seeded roles (prisma/seed-data/roles.ts). systemRoleType is used for the match and then dropped. SUPER_ADMIN is platform-level and is not migrated.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String? | Role.workspaceId | T2 workspace (system roles with tenant_id NULL are matched by name and not duplicated) |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| isSystem | Boolean | isSystem | T1 copy |
| systemRoleType | String? | — | used to match the seeded Oakportal role by name; then dropped |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | — | drop: no Oakportal column |

### Step 3. RolePermission → RolePermission

Oakcloud table `role_permissions`. Treatment: **DERIVE**. Built from Permission.resource/action. Actions: create->CREATE, read->READ, update->UPDATE, delete->DELETE, export->READ, import->CREATE, manage->all four. Seeded Oakportal roles keep their seeded grants; only custom roles get translated grants (sign-off needed).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| roleId | String | roleId | T1 copy |
| permissionId | String | — | replaced by resource + action (see DERIVE rule) |
| createdAt | DateTime | — | drop |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `resource`, `action`.

### Step 4. User → User

Oakcloud table `users`. Treatment: **MERGE**. Merged by lower-cased email across tenants. name = firstName + ' ' + lastName. isActive=false or deletedAt set -> status DISABLED. passwordHash carried per the password rule (MAPPING.md).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| email | String | email | T1 copy |
| passwordHash | String | passwordHash | T1 copy |
| firstName | String | User.name | concatenate firstName + ' ' + lastName |
| lastName | String | User.name | concatenate firstName + ' ' + lastName |
| isActive | Boolean | User.status | T7: false -> DISABLED, true -> ACTIVE |
| lastLoginAt | DateTime? | lastLoginAt | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | User.status | set -> DISABLED |
| mustChangePassword | Boolean | mustChangePassword | T1 copy |
| passwordResetToken | String? | — | drop: in-flight reset token (expires; users ask again) |
| passwordResetExpires | DateTime? | — | drop: in-flight reset token |
| passwordChangedAt | DateTime? | — | drop: no Oakportal column |
| tenantId | String? | Membership.workspaceId | T2: one Membership per (user, workspace) |

### Step 5. UserRoleAssignment → Membership

Oakcloud table `user_role_assignments`. Treatment: **RENAME**. One Membership per (user, workspace). companyId must be null: Oakportal roles are not company-scoped, so rows with companyId are reported. More than one role per user keeps the highest role and reports the rest.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| userId | String | userId | T1 copy |
| roleId | String | Membership.roleId | highest role kept when a user has several (D-15) |
| companyId | String? | — | DROP-DECIDED: Oakportal roles are not company-scoped; rows with a value are reported (D-13) |
| createdAt | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`, `status`.

### Step 6. Connector → Connector

Oakcloud table `connectors`. Treatment: **COPY**. Type, provider and settings are worked out from the Oakcloud provider (OPENROUTER, ANTHROPIC, OPENAI become AI; SHAREPOINT becomes SHAREPOINT with provider microsoft-graph; others are not carried). credentials re-encrypted (Oakcloud cipher -> Oakportal cipher) after reshaping to the Oakportal connector form (MAPPING R10, R23). Rows with deletedAt, with no workspace, or of another tenant are skipped. A connector whose secret is locked in the backup is not migrated, and the report says why.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| workspaceId | String? | workspaceId | T1 copy |
| name | String | name | T1 copy |
| type | ConnectorType | Connector.type | derived from provider: AI for OPENROUTER, ANTHROPIC and OPENAI; SHAREPOINT for SHAREPOINT |
| provider | ConnectorProvider | Connector.provider | lower-cased for AI (openrouter, anthropic, openai); microsoft-graph for SharePoint |
| credentials | String | Connector.configEncrypted | T10: decrypt with the source key, re-encrypt with the target key |
| settings | Json? | Connector.configEncrypted | T10: merged into the encrypted config JSON |
| isEnabled | Boolean | Connector.status | true -> ENABLED, false -> DISABLED |
| isDefault | Boolean | isDefault | T1 copy |
| callCount | Int | Connector.calls | copy |
| lastUsedAt | DateTime? | lastUsedAt | T1 copy |
| lastTestedAt | DateTime? | lastTestedAt | T1 copy |
| lastTestResult | String? | Connector.lastTestStatus / lastTestMessage | map to PASSED or FAILED; unknown text goes to lastTestMessage |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | — | rows with a value are skipped |

### Step 7. ConnectorModelConfig → ConnectorModelConfig

Oakcloud table `connector_model_configs`. Treatment: **COPY**. Copied after Connector.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| connectorId | String | connectorId | T1 copy |
| modelId | String | modelId | T1 copy |
| isEnabled | Boolean | isEnabled | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 8. ConnectorUsageLog → ConnectorUsageLog

Oakcloud table `connector_usage_logs`. Treatment: **COPY**. Usage log. Prompts and answers were never stored, so nothing sensitive is copied.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| connectorId | String | connectorId | T1 copy |
| workspaceId | String? | workspaceId | T1 copy |
| userId | String? | userId | T1 copy |
| model | String | model | T1 copy |
| provider | String | provider | T1 copy |
| inputTokens | Int | inputTokens | T1 copy |
| outputTokens | Int | outputTokens | T1 copy |
| totalTokens | Int | totalTokens | T1 copy |
| costCents | Int | costCents | T1 copy |
| latencyMs | Int? | latencyMs | T1 copy |
| operation | String? | operation | T1 copy |
| success | Boolean | success | T1 copy |
| errorMessage | String? | errorMessage | T1 copy |
| metadata | Json? | metadata | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |

### Step 9. WorkspaceLetterhead → WorkspaceLetterhead

Oakcloud table `tenant_letterheads`. Treatment: **RENAME**. tenant_letterheads -> WorkspaceLetterhead. headerImageUrl/footerImageUrl/logoUrl pointing at local files become StoredFile rows (T6); external URLs are dropped and reported.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | WorkspaceLetterhead.workspaceId | T2 |
| header_html | String? | headerHtml | T1 copy |
| footer_html | String? | footerHtml | T1 copy |
| header_image_url | String? | WorkspaceLetterhead.headerImageFileId | T6 if local; external URL dropped and reported |
| footer_image_url | String? | WorkspaceLetterhead.footerImageFileId | T6 if local; external URL dropped and reported |
| logo_url | String? | WorkspaceLetterhead.logoFileId | T6 if local; external URL dropped and reported |
| page_margins | Json | pageMargins | T1 copy |
| is_enabled | Boolean | isEnabled | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 10. BackupSchedule → BackupSchedule

Oakcloud table `backup_schedules`. Treatment: **DROP** (D-04), not migrated; the table below is kept for reference. Copied once the target workspace exists.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| cron_pattern | String | cronPattern | T1 copy |
| is_enabled | Boolean | isEnabled | T1 copy |
| timezone | String | timezone | T1 copy |
| retention_days | Int | retentionDays | T1 copy |
| max_backups | Int | maxBackups | T1 copy |
| last_run_at | DateTime? | lastRunAt | T1 copy |
| last_backup_id | String? | lastBackupId | T1 copy |
| next_run_at | DateTime? | nextRunAt | T1 copy |
| last_error | String? | lastError | T1 copy |
| consecutive_failures | Int | consecutiveFailures | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 11. BackupSettings → BackupSettings

Oakcloud table `backup_settings`. Treatment: **DROP** (D-04). Not migrated: the backup password ciphertext cannot move (Oakportal sets its own backup password) and the schedule is set up again in Setup. The table below is kept for reference.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| password_ciphertext | String? | passwordCiphertext | T1 copy |
| password_updated_at | DateTime? | passwordUpdatedAt | T1 copy |
| schedule_enabled | Boolean | scheduleEnabled | T1 copy |
| cron_pattern | String | cronPattern | T1 copy |
| timezone | String | timezone | T1 copy |
| max_backups | Int | maxBackups | T1 copy |
| next_run_at | DateTime? | nextRunAt | T1 copy |
| last_run_at | DateTime? | lastRunAt | T1 copy |
| last_backup_id | String? | lastBackupId | T1 copy |
| last_error | String? | lastError | T1 copy |
| consecutive_failures | Int | consecutiveFailures | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |
| sharepoint_connector_id | String? | sharePointConnectorId | T1 copy |
| sharepoint_drive_id | String? | sharePointDriveId | T1 copy |
| sharepoint_folder_id | String? | sharePointFolderId | T1 copy |
| sharepoint_folder_name | String? | sharePointFolderName | T1 copy |
| sharepoint_folder_url | String? | sharePointFolderUrl | T1 copy |
| sharepoint_max_backups | Int | sharePointMaxBackups | T1 copy |

### Step 12. AuditLog → AuditLog

Oakcloud table `audit_logs`. Treatment: **RENAME**. Copied in time order. Mapping in MAPPING.md (audit rule). Insert needs the migration role, since AuditLog is append-only.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String? | AuditLog.workspaceId | T2 |
| userId | String? | AuditLog.actorId + actorType | actorType PERSON when set, SYSTEM when null; actorName from User.name |
| companyId | String? | — | no column: kept in after.migrated.companyId |
| action | AuditAction | action | T1 copy (String; enum not in Oakportal) |
| entityType | String | AuditLog.resource | copy |
| entityId | String | AuditLog.resourceId | copy |
| changeSource | ChangeSource | AuditLog.channel | T7: MANUAL->PORTAL, API->MCP, SYSTEM->SYSTEM, BIZFILE_UPLOAD->PORTAL (summary says so) |
| changes | Json? | AuditLog.before / after | split into before and after when the JSON has them; else after |
| reason | String? | AuditLog.summary | summary = 'Migrated from Oakcloud: ' + entityName + ' ' + action + (reason ? ' (' + reason + ')' : '') |
| summary | String? | summary | T1 copy |
| entityName | String? | AuditLog.summary | see reason |
| metadata | Json? | — | no column: kept in after.migrated.metadata |
| ipAddress | String? | AuditLog.ip | copy |
| userAgent | String? | — | no column: kept in after.migrated.userAgent |
| requestId | String? | — | no column: kept in after.migrated.requestId |
| sessionId | String? | — | no column: kept in after.migrated.sessionId |
| createdAt | DateTime | AuditLog.at | copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `actorName`, `proposalId`.

### Step 13. ExchangeRate → ExchangeRate

Oakcloud table `exchange_rates`. Treatment: **COPY-PER-WS**. Global rows (tenant_id NULL) are copied into the target workspace. Tenant-specific rows are kept. rate/inverseRate are Decimal(18,8).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String? | workspaceId | T2 workspace id (target workspace) |
| source_currency | String | sourceCurrency | T1 copy |
| target_currency | String | targetCurrency | T1 copy |
| rate | Decimal | rate | T1 copy (Decimal kept) |
| inverse_rate | Decimal? | inverseRate | T1 copy (Decimal kept) |
| rate_date | DateTime | rateDate | T5 date-only at SG calendar day |
| rate_type | ExchangeRateType | rateType | T1 copy (enum kept) |
| is_manual_override | Boolean | isManualOverride | T1 copy |
| manual_reason | String? | manualReason | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| fetched_at | DateTime | fetchedAt | T1 copy |
| source_ref | String? | sourceRef | T1 copy |
| source_hash | String? | sourceHash | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 14. Company → Company

Oakcloud table `companies`. Treatment: **COPY**. Money to cents (incorporation date to @db.Date). Oakportal-only fields (stage, riskRating, ownerUserId, screening) take their defaults or the ownerUserId from the owner rule.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| uen | String | uen | T1 copy |
| name | String | name | T1 copy |
| display_alias | String? | displayAlias | T1 copy |
| formerName | String? | formerName | T1 copy |
| dateOfNameChange | DateTime? | dateOfNameChange | T1 copy |
| entityType | EntityType | entityType | T1 copy (enum kept) |
| status | CompanyStatus | status | T1 copy (enum kept) |
| statusDate | DateTime? | statusDate | T1 copy |
| incorporationDate | DateTime? | Company.incorporationDate | T5 date-only (@db.Date) at the Singapore calendar day |
| registrationDate | DateTime? | registrationDate | T1 copy |
| dateOfAddress | DateTime? | dateOfAddress | T1 copy |
| primarySsicCode | String? | primarySsicCode | T1 copy |
| primarySsicDescription | String? | primarySsicDescription | T1 copy |
| secondarySsicCode | String? | secondarySsicCode | T1 copy |
| secondarySsicDescription | String? | secondarySsicDescription | T1 copy |
| financialYearEndDay | Int? | financialYearEndDay | T1 copy |
| financialYearEndMonth | Int? | financialYearEndMonth | T1 copy |
| fyeAsAtLastAr | DateTime? | fyeAsAtLastAr | T1 copy |
| homeCurrency | String? | homeCurrency | T1 copy |
| lastAgmDate | DateTime? | lastAgmDate | T1 copy |
| lastArFiledDate | DateTime? | lastArFiledDate | T1 copy |
| accountsDueDate | DateTime? | accountsDueDate | T1 copy |
| paidUpCapitalCurrency | String? | paidUpCapitalCurrency | T1 copy |
| paidUpCapitalAmount | Decimal? | Company.paidUpCapitalCents | T3 cents |
| issuedCapitalCurrency | String? | issuedCapitalCurrency | T1 copy |
| issuedCapitalAmount | Decimal? | Company.issuedCapitalCents | T3 cents |
| hasCharges | Boolean | hasCharges | T1 copy |
| current_officer_count | Int | currentOfficerCount | T1 copy |
| current_shareholder_count | Int | currentShareholderCount | T1 copy |
| active_charge_count | Int | activeChargeCount | T1 copy |
| document_count | Int | documentCount | T1 copy |
| has_poc | Boolean | hasPoc | T1 copy |
| isGstRegistered | Boolean | isGstRegistered | T1 copy |
| gstRegistrationNumber | String? | gstRegistrationNumber | T1 copy |
| gstRegistrationDate | DateTime? | gstRegistrationDate | T1 copy |
| isRegisteredCharity | Boolean | isRegisteredCharity | T1 copy |
| charityRegistrationDate | DateTime? | charityRegistrationDate | T1 copy |
| charityUEN | String? | charityUEN | T1 copy |
| isIPC | Boolean | isIPC | T1 copy |
| ipcEffectiveDate | DateTime? | ipcEffectiveDate | T1 copy |
| ipcExpiryDate | DateTime? | ipcExpiryDate | T1 copy |
| annualReceiptsOrExpenditure | Decimal? | Company.annualReceiptsOrExpenditureCents | T3 cents |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| aggregate_revision | Int | aggregateRevision | T1 copy |
| deletedAt | DateTime? | deletedAt | T1 copy |
| deletedReason | String? | deletedReason | T1 copy |
| task_integration_context | Json? | taskIntegrationContext | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `stage`, `riskRating`, `ownerUserId`, `screeningStatus`, `screenedAt`.

