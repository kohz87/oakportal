export const READ_OPERATIONS = ["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "findMany", "count", "aggregate", "groupBy"];
export const WRITE_OPERATIONS = ["update", "updateMany", "delete", "deleteMany"];
export const CREATE_OPERATIONS = ["create", "createMany", "createManyAndReturn"];
export const KNOWN_OPERATIONS = [...READ_OPERATIONS, ...WRITE_OPERATIONS, ...CREATE_OPERATIONS, "upsert"];

// AuditLog is append-only through the scoped client.
export const AUDIT_LOG_BLOCKED = ["update", "updateMany", "upsert", "delete", "deleteMany"];

// Json columns hold plain data, so object values in them are not nested writes.
export const JSON_FIELDS: Record<string, readonly string[]> = {
  AuditLog: ["before", "after"],
  Proposal: ["changes"],
  ScoreJobLink: ["pageContext"],
  SavedConversation: ["messages"],
  Company: ["taskIntegrationContext"],
  ClientService: ["fieldValues"],
  DeadlineRuleVersion: ["recurrence", "applicability"],
  DeadlineRuleParameterDefinition: ["defaultValue", "validation"],
  DeadlineMilestoneTemplate: ["dateExpression"],
  ServiceVariantDeadlineRule: ["parameterDefaults", "scheduleDefaults"],
  ClientServiceDeadlineRule: ["parameterValues", "parameterProvenance", "scheduleEntries"],
  ServiceCycle: ["recurrenceAnchor", "sourceSnapshot"],
  TaskPipelineStage: ["actionConfig"],
  TaskStage: ["actionConfig"],
  Document: ["extractedData"],
  ProcessingDocument: ["lastError"],
  DocumentPage: ["ocrJson", "textAcquisitionSignals"],
  DocumentStateEvent: ["metadata"],
  DocumentTemplate: ["contentJson", "placeholders", "resolutionPreset"],
  TemplatePartial: ["contentJson", "placeholders"],
  TemplatePartialDraft: ["contentJson"],
  GenerationWizardDraft: ["state"],
  WorkspaceLetterhead: ["pageMargins"],
  GeneratedDocument: ["contentJson", "placeholderData", "metadata"],
  DocumentGenerationBatch: ["masterFieldValues", "taskContext"],
  DocumentGenerationBatchItem: ["configuration", "editedContentJson", "validationDiagnostics", "lastError"],
  DocumentDraft: ["contentJson", "metadata"],
  EsigningEnvelope: ["consentDisclosureSnapshot", "metadata"],
  EsigningEnvelopeEvent: ["metadata"],
  EsigningIssuedArtifact: ["sourceDigests"],
  Form: ["settings"],
  FormField: ["options", "validation", "condition"],
  FormOptionPreset: ["options"],
  FormSubmission: ["answers", "metadata"],
  FormDraft: ["answers", "metadata"],
  DocumentExtraction: ["extractedFields"],
  VaultFinancialExtraction: ["flags"],
  ProposalField: ["currentValue", "incomingValue"],
  ServiceAgreement: ["authorizedRepresentativeSnapshots", "signerContactIds"],
  ServiceAgreementItem: ["fieldValues", "partialPlaceholdersSnapshot", "partialDependencySnapshot"],
  ServiceVariantFeeTemplate: ["tieredPricing"],
  ClientServiceFeeLine: ["scheduleConfig", "tieredPricing"],
  BillingCoverageIssue: ["details"],
  ConnectorUsageLog: ["metadata"],
  AgentActionReceipt: ["result"],
  WorkspaceBackup: ["manifestJson", "errorDetails"],
  ContactMergeOperation: ["masterSnapshot", "sourceSnapshots", "fingerprints", "fieldDecisions", "movedRecordCounts", "matchingReasons"],
};
