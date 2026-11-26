# Dropped and gap models and fields

Every Oakcloud table and column that is not carried into Oakportal, with the reason. Mapping rules are in [MAPPING.md](MAPPING.md). Open decisions (D-xx) are listed in MAPPING.md section 4.

GAP means business data with no Oakportal model yet, so it is not migrated until a decision is made. DROP means not migrated, for the reason given.

## 1. Models not migrated

| Oakcloud model | Oakcloud table | Treatment | Columns | Reason |
|---|---|---|---|---|
| BackupSchedule | `backup_schedules` | DROP | 13 | Backups are not migrated (D-04); the schedule is set up again in Setup. |
| BackupSettings | `backup_settings` | DROP | 20 | Global singleton holding a backup password ciphertext that cannot move to Oakportal's key; set up again in Setup (D-04). |
| FormDraft | `form_drafts` | DROP | 12 | Oakportal needs a draft token and an encrypted copy that Oakcloud never kept. Respondents start again. |
| ContactFormLink | `contact_form_links` | DROP | 11 | Oakportal's model needs a token Oakcloud never had. Linking a contact to a submission is redone from the submission. |
| Permission | `permissions` | DROP | 4 | Oakportal has no permission table. Permissions are PermissionAction values plus a resource string, held in RolePermission. Oakcloud's catalogue (7 actions incl. export, import, manage) is translated in RolePermission. |
| UserPreference | `user_preferences` | DROP | 6 | No Oakportal model. Per-user UI preferences are rebuilt by use. |
| PerformanceMeasurement | `performance_measurements` | DROP | 8 | Client-side telemetry, not business data. |
| WorkspaceConnectorAccess | `workspace_connector_access` | DROP | 6 | Oakcloud shares one connector across tenants. Oakportal is a single workspace, so there is nothing to share. |
| AiConversation | `ai_conversations` | DROP | 8 | AI chat history. Score (Phase 8) replaces the assistant. The history stays in the Oakcloud archive. |
| WorkspaceBackup | `tenant_backups` | DROP | 23 | Oakcloud backup archives use Oakcloud's table layout and cannot be restored into Oakportal. Recommended: keep the Oakcloud archives outside Oakportal and do not migrate the rows (decision D-04). |
| SystemBackup | `system_backups` | DROP | 24 | Platform-wide Oakcloud backups. Not part of one firm's data. |
| ContactFormSuggestionDismissal | `contact_form_suggestion_dismissals` | DROP | 7 | UI suggestion dismissals. Reset on purpose; suggestions reappear once and can be dismissed again. |
| ClientPortalUser | `client_portal_users` | GAP | 12 | Client portal accounts with password hashes and MFA secrets. Oakportal has no client accounts yet (decision D-06). |
| DocumentRevision | `document_revisions` | GAP | 49 | Bookkeeping revisions of bills and invoices (posting, reconciliation). Oakportal has no revision model (decision D-07). |
| DocumentRevisionLineItem | `document_revision_line_items` | GAP | 15 | Line items of DocumentRevision. Follows DocumentRevision (decision D-07). |
| VendorAlias | `vendor_aliases` | GAP | 9 | Name aliases used by the bookkeeping intake. Follows D-07. |
| CustomerAlias | `customer_aliases` | GAP | 9 | Name aliases used by the bookkeeping intake. Follows D-07. |
| ProcessingAttempt | `processing_attempts` | DROP | 12 | Pipeline attempt log. Pipeline internals are not ported. |
| ProcessingCheckpoint | `processing_checkpoints` | DROP | 6 | Pipeline checkpoint state. Not ported. |
| SplitPlan | `split_plans` | DROP | 10 | Split plans for container PDFs. Oakportal has no container model. Child documents are migrated only if they have their own Document row (decision D-03). |
| IdempotencyRecord | `idempotency_records` | DROP | 9 | API replay cache. Expires; not business data. |
| WebhookSubscription | `webhook_subscriptions` | DROP | 11 | Oakcloud outbound webhooks. Oakportal has no webhook feature (decision D-08). |
| PublicHolidaySourceRecord | `public_holiday_source_records` | DROP | 11 | Cache of the public holiday feed. Re-fetched by the Phase 5 sync, so not copied. |
| PublicHolidaySyncState | `public_holiday_sync_state` | DROP | 16 | Sync bookkeeping for the cache above. Re-created by the sync. |
| CompanyMonitoringCoverage | `company_monitoring_coverages` | GAP | 19 | Compliance monitoring coverage. Oakportal has not ported it (decision D-05). |
| ClientServiceObligationScope | `client_service_obligation_scopes` | GAP | 12 | Obligation scopes confirmed per service. Follows D-05. |
| DeadlineOccurrenceCoverageLink | `deadline_occurrence_coverage_links` | GAP | 9 | Links between deadlines and monitoring coverage. Follows D-05. |
| DeadlineResponsibilityChange | `deadline_responsibility_changes` | GAP | 12 | History of who files a deadline (our firm vs. another provider). Follows D-05. |
| CompanyComplianceIssue | `company_compliance_issues` | GAP | 14 | Open compliance issues per company. Follows D-05. |
| ServiceScheduleReconciliationRequest | `service_schedule_reconciliation_requests` | DROP | 20 | Job queue for schedule reconciliation. Oakportal reconciles through the daily job, so the queue is not copied. |
| TaskEsigningPreparation | `task_esigning_preparations` | DROP | 17 | Background queue that turns a task into an envelope. The resulting EsigningEnvelope and TaskStageOutcome are kept; the queue row is not. |
| TaskCompanyRecoveryContext | `task_company_recovery_contexts` | DROP | 8 | Transient recovery state for a task that links back to a company. Not migrated. |
| SentrowebCheckRun | `sentroweb_check_runs` | GAP | 16 | Screening run history. Screening connector is Phase 5 (decision D-05). |
| SentrowebCheckResult | `sentroweb_check_results` | GAP | 28 | Screening results, with evidence PNG keys. Follows SentrowebCheckRun. |
| BankAccount | `bank_accounts` | GAP | 12 | Bank reconciliation is not ported (decision D-07). |
| BankTransaction | `bank_transactions` | GAP | 16 | Bank reconciliation. Follows D-07. |
| MatchGroup | `match_groups` | GAP | 16 | Matching of bank transactions to revisions. Follows D-07. |
| MatchGroupItem | `match_group_items` | GAP | 6 | Items of MatchGroup. Follows D-07. |
| ReconciliationPeriod | `reconciliation_periods` | GAP | 11 | Reconciliation periods. Follows D-07. |
| AccountingIntegration | `accounting_integrations` | DROP | 13 | Holds OAuth access and refresh tokens. Tokens must not move. Reconnect in Phase 5 (accounting connectors are planned). |
| ExternalPosting | `external_postings` | GAP | 14 | Postings to an accounting system. Follows D-07 and the accounting connector. |
| FieldMapping | `field_mappings` | GAP | 8 | Field mappings for accounting integrations. Follows D-07. |
| BusinessAssistantConversation | `business_assistant_conversations` | DROP | 9 | Business Assistant replaced by Score (Phase 8). Not migrated. |
| BusinessAssistantMessage | `business_assistant_messages` | DROP | 20 | Business Assistant replaced by Score (Phase 8). Not migrated. |
| BusinessAssistantRun | `business_assistant_runs` | DROP | 19 | Business Assistant replaced by Score (Phase 8). Not migrated. |
| BusinessAssistantRunItem | `business_assistant_run_items` | DROP | 24 | Business Assistant replaced by Score (Phase 8). Not migrated. |
| BusinessAssistantRunStep | `business_assistant_run_steps` | DROP | 17 | Business Assistant replaced by Score (Phase 8). Not migrated. |
| BusinessAssistantProposal | `business_assistant_proposals` | DROP | 16 | Business Assistant replaced by Score (Phase 8). Proposals in Oakportal come from the intake inbox, not from this table. |
| BusinessAssistantApproval | `business_assistant_approvals` | DROP | 14 | Business Assistant replaced by Score (Phase 8). |
| BusinessAssistantReview | `business_assistant_reviews` | DROP | 14 | Business Assistant replaced by Score (Phase 8). |
| BusinessAssistantFeedback | `business_assistant_feedback` | DROP | 13 | Business Assistant replaced by Score (Phase 8). |
| BusinessAssistantMemory | `business_assistant_memories` | DROP | 20 | Learned memories are not carried over unreviewed. Score owns learning (decision D-11). |
| BusinessAssistantLearningChange | `business_assistant_learning_changes` | DROP | 19 | Learning change history. Score owns learning (D-11). |
| BusinessAssistantLearningActiveTarget | `business_assistant_learning_targets` | DROP | 12 | Active learning targets. Score owns learning (D-11). |
| BusinessAssistantActionRequest | `business_assistant_action_requests` | DROP | 12 | Business Assistant replaced by Score (Phase 8). |
| BusinessAssistantCapacitySlot | `business_assistant_capacity_slots` | DROP | 12 | Concurrency slots for the assistant. Transient. |
| BizFileOperationReceipt | `bizfile_operation_receipts` | DROP | 19 | BizFile operation receipts. BizFile writes are not ported; Score or the intake inbox replaces them (D-12). |
| BizFileOperationEvidence | `bizfile_operation_evidence` | DROP | 8 | Evidence for BizFile operations. Follows D-12. |
| BizFileOperationEffectIntent | `bizfile_operation_effect_intents` | DROP | 16 | Queued BizFile effects. Transient. Follows D-12. |

## 2. Fields not carried over, inside migrated models

Each line is one Oakcloud column with no Oakportal field. Fields that are mapped to another name, or to a StoredFile or cents, are in the column files, not here.

- Workspace.contactEmail (String?): no Oakportal column (contact details are kept in Setup)
- Workspace.contactPhone (String?): no Oakportal column
- Workspace.settings (Json?): Oakcloud-specific JSON settings
- Workspace.maxUsers (Int): plan limits do not exist in Oakportal
- Workspace.maxCompanies (Int): plan limits do not exist in Oakportal
- Workspace.maxStorageMb (Int): plan limits do not exist in Oakportal
- Workspace.primaryColor (String?): Oakportal uses the fixed token palette
- Workspace.deletedAt (DateTime?): a deleted tenant is not migrated
- Workspace.deletedReason (String?): drop
- Workspace.activatedAt (DateTime?): no Oakportal column
- Workspace.suspendedAt (DateTime?): no Oakportal column
- Workspace.suspendReason (String?): no Oakportal column
- Role.systemRoleType (String?): used to match the seeded Oakportal role by name; then dropped
- Role.updatedAt (DateTime): no Oakportal column
- RolePermission.permissionId (String): replaced by resource + action (see DERIVE rule)
- RolePermission.createdAt (DateTime): drop
- User.passwordResetToken (String?): in-flight reset token (expires; users ask again)
- User.passwordResetExpires (DateTime?): in-flight reset token
- User.passwordChangedAt (DateTime?): no Oakportal column
- UserRoleAssignment.companyId (String?): DROP-DECIDED: Oakportal roles are not company-scoped; rows with a value are reported (D-13)
- Connector.deletedAt (DateTime?): rows with a value are skipped
- AuditLog.companyId (String?): no column: kept in after.migrated.companyId
- AuditLog.metadata (Json?): no column: kept in after.migrated.metadata
- AuditLog.userAgent (String?): no column: kept in after.migrated.userAgent
- AuditLog.requestId (String?): no column: kept in after.migrated.requestId
- AuditLog.sessionId (String?): no column: kept in after.migrated.sessionId
- ProcessingDocument.is_container (Boolean): split containers are not ported (D-03)
- ProcessingDocument.parent_processing_doc_id (String?): split containers (D-03)
- ProcessingDocument.page_from (Int?): split containers (D-03)
- ProcessingDocument.page_to (Int?): split containers (D-03)
- ProcessingDocument.root_document_id (String?): split containers (D-03)
- ProcessingDocument.version (Int): no Oakportal column
- ProcessingDocument.deleted_at (DateTime?): rows with a value are skipped
- ProcessingDocument.deleted_reason (String?): rows with a value are skipped
- ProcessingDocument.current_revision_id (String?): revisions are GAP (D-07)
- ProcessingDocument.lock_version (Int): transient edit lock
- ProcessingDocument.locked_by_id (String?): transient edit lock
- ProcessingDocument.locked_at (DateTime?): transient edit lock
- ProcessingDocument.lock_expires_at (DateTime?): transient edit lock
- DocumentExtraction.extraction_type (ExtractionType): Oakportal has one extraction type
- DocumentExtraction.prompt_version (String): pipeline internal
- DocumentExtraction.extraction_schema_version (String): no Oakportal column: not carried over
- DocumentExtraction.input_fingerprint (String?): no Oakportal column: not carried over
- DocumentExtraction.selector_version (String?): no Oakportal column: not carried over
- DocumentExtraction.raw_text (String?): pipeline internal
- DocumentExtraction.confidence_json (Json): no Oakportal column: not carried over
- DocumentExtraction.evidence_json (Json?): no Oakportal column: not carried over
- DocumentExtraction.has_embedded_text (Boolean): no Oakportal column: not carried over
- DocumentExtraction.text_acquisition_json (Json?): no Oakportal column: not carried over
- DocumentExtraction.ocr_provider (String?): no Oakportal column: not carried over
- DocumentExtraction.prompt_tokens (Int?): usage counters
- DocumentExtraction.completion_tokens (Int?): usage counters
- DocumentExtraction.tokens_used (Int?): usage counters
- DocumentExtraction.latency_ms (Int?): usage counters
- DocumentExtraction.provider_request_id (String?): provider trace id
- FormDraft.code (String): resume code; the token link replaces it

## 3. Oakportal models with no Oakcloud source

Not copied from Oakcloud. Membership is built from UserRoleAssignment and StoredFile from storage paths (rules R9 and R12). The others start empty after migration:

- DocumentRequestRecipient (`DocumentRequestRecipient`)
- DocumentRequestItem (`DocumentRequestItem`)
- DocumentContactLink (`DocumentContactLink`)
- EsigningRecipientDocument (`EsigningRecipientDocument`)
- Membership (`Membership`)
- Session (`Session`)
- PasswordResetToken (`PasswordResetToken`)
- AuthAttempt (`AuthAttempt`)
- ProposalField (`ProposalField`)
- StoredFile (`StoredFile`)
- OutboxEmail (`OutboxEmail`)
- JobRun (`JobRun`)
- McpToolSetting (`McpToolSetting`)
- AgentToken (`AgentToken`)
- ScoreConnection (`ScoreConnection`)

Session, PasswordResetToken and AuthAttempt start empty, so every user signs in again.

## 4. Oakcloud enums not in Oakportal

- ScheduleReconciliationScopeType
- ScheduleReconciliationStatus
- MonitoringCoverageSource
- MonitoringCoverageStatus
- ObligationScopeConfirmation
- CoverageLinkReason
- CompanyComplianceIssueType
- TaskEsigningPreparationStatus
- AuditAction
- ChangeSource
- ConnectorProvider
- ExtractionType
- RevisionType
- RevisionStatus
- ValidationStatus
- RevisionPostingStatus
- RevisionReconciliationStatus
- ProcessingStep
- AttemptStatus
- SplitMethod
- CheckpointStatus
- BankTransactionType
- ReconciliationStatus
- MatchType
- MatchMethod
- MatchGroupStatus
- PeriodStatus
- PostingStatus
- BusinessAssistantConversationStatus
- BusinessAssistantMessageRole
- BusinessAssistantMessageType
- BusinessAssistantMessageStatus
- BusinessAssistantRunStatus
- BusinessAssistantItemState
- BusinessAssistantExecutionOutcome
- BusinessAssistantReviewOutcome
- BusinessAssistantEffectStatus
- BusinessAssistantStage
- BusinessAssistantAttemptStatus
- BusinessAssistantProposalStatus
- BusinessAssistantApprovalDecision
- BusinessAssistantReviewVerdict
- BusinessAssistantConformance
- BusinessAssistantSourceAlignment
- BusinessAssistantFeedbackTarget
- BusinessAssistantFeedbackEvent
- BusinessAssistantAdjudicationStatus
- BusinessAssistantMemoryScope
- BusinessAssistantMemoryRisk
- BusinessAssistantMemoryState
- BusinessAssistantLearningTarget
- BusinessAssistantLearningState
- BusinessAssistantActionKind
- BusinessAssistantActionStatus
- BizFileOperationMode
- BizFileOperationStatus
- BizFileOperationEffectStatus
- BizFileOperationEvidenceKind
- BizFileOperationEffectState
- SentrowebCheckRunStatus
- SentrowebCheckOverallResult
- SentrowebEntityKind
- SentrowebSearchType
- SentrowebResultStatus
- AuditAction and ChangeSource: rule R17.
