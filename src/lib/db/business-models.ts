// Models that hold workspace data. getScopedDb() adds workspaceId to every query on these.
// Identity models (User, Session, Membership, Workspace, RolePermission, PasswordResetToken, UserPasswordHistory, JobRun)
// are not reachable through getScopedDb; they are used raw inside the allowed folders only.
export const BUSINESS_MODELS = ["AuditLog", "Proposal", "Connector", "StoredFile", "OutboxEmail", "Role",
  "Company", "CompanyFormerName", "CompanyAddress", "CompanySharePointFolder", "NoteTab", "CompanyOfficer",
  "ShareCapital", "CompanyShareholder", "CompanyAuditor", "CompanyCharge", "Contact", "ContactDetail", "EsigningPinnedSigner",
  "CompanyContact", "ContactDuplicateDecision", "ContactMergeOperation", "UserCompanyAssignment",
  "Communication", "AcraEntity", "AcraSyncState", "SsicCode",
  "ServiceFamily", "ServiceVariant", "BusinessCalendar", "BusinessHoliday", "DeadlineRule", "DeadlineRuleVersion",
  "DeadlineRuleParameterDefinition", "DeadlineMilestoneTemplate", "ServiceVariantDeadlineRule",
  "ClientServiceDeadlineRule", "ClientService", "ServiceCycle", "DeadlineOccurrence", "CompanyFinancialPeriod",
  "TaskPipeline", "TaskPipelineVersion", "TaskPipelineStage", "Task", "TaskStage", "TaskStageChecklistItem",
  "TaskStageOutcome",
  "Document", "ProcessingDocument", "DocumentPage", "DocumentTag", "ProcessingDocumentTag", "DocumentLink",
  "DocumentContactLink", "DuplicateDecision", "DocumentStateEvent", "DocumentDerivedFile", "ClientRequest",
  "DocumentRequestRecipient", "DocumentRequestItem", "DocumentTemplate", "TemplatePartial", "TemplatePartialDraft", "GenerationWizardDraft", "WorkspaceLetterhead",
  "DocumentTemplatePreset", "DocumentTemplatePresetItem", "GeneratedDocument", "DocumentSection",
  "DocumentGenerationBatch", "DocumentGenerationBatchItem", "DocumentComment", "DocumentDraft",
  "EsigningEnvelope", "EsigningEnvelopeDocument", "EsigningEnvelopeRecipient", "EsigningRecipientDocument",
  "EsigningDocumentFieldDefinition", "EsigningDocumentFieldValue", "EsigningEnvelopeEvent", "EsigningIssuedArtifact",
  "EsigningSharePointFiling", "EsigningEmailDelivery", "EsigningEmailDeliveryAttempt",
  "Form", "FormField", "FormOptionPreset", "FormSubmission", "FormDraft", "FormUpload", "FormUrlHealth",
  "ContactFormLink", "DocumentExtraction", "ProposalField",
  "ServiceAgreement", "ServiceAgreementEntity", "ServiceAgreementItem", "ServiceAgreementItemEntity",
  "ServiceAgreementFeeLine", "ServiceVariantFeeTemplate", "ClientServiceFeeLine", "BillingOccurrence",
  "BillingCoverageIssue", "ExchangeRate", "ChartOfAccount", "ChartOfAccountsMapping",
  "ConnectorUsageLog", "ConnectorModelConfig", "WorkspaceBackup", "BackupSchedule", "McpToolSetting", "AgentToken", "AgentActionReceipt",
  "ScoreConnection", "ScoreTrigger", "ScoreJobLink", "SignatureSpecimen", "ScoreManualChoice", "SavedConversation",
  "VaultFinancialExtraction", "VaultExtractionLine",
  "MailboxSyncState", "MailboxMessageLink", "CalendarEventLink", "FirmCalendar",
  "Automation", "AutomationStep", "AutomationEvent", "AutomationRun", "AutomationStepRun",
] as const;

export type BusinessModel = (typeof BUSINESS_MODELS)[number];
