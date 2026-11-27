// What this run does not carry over, with the decision that says so. Written into every report.
export const GAPS: string[] = [
  "D-04 Backups (WorkspaceBackup, SystemBackup, BackupSchedule, BackupSettings): not migrated; Oakcloud archives stay with Oakcloud, and Oakportal's backup password and schedule are set up again in Setup.",
  "D-05 Monitoring coverage, obligation scopes, coverage links, responsibility changes, compliance issues, Sentroweb history: not migrated.",
  "D-06 Client portal accounts (ClientPortalUser): not migrated.",
  "D-07 Bookkeeping: revisions, line items, vendor and customer aliases, bank accounts and transactions, match groups, reconciliation, external postings, field mappings: not migrated.",
  "D-08 Outbound webhooks (WebhookSubscription): not migrated.",
  "D-10 Document request items (DocumentRequestItem, DocumentRequestRecipient): not copied; client requests are copied with new tokens.",
  "D-11 Business Assistant memories and learning state: not migrated.",
  "D-12 BizFile operation receipts, evidence and effects: not migrated.",
  "Sessions, password-reset tokens and auth attempts: not migrated (R11, R19). Users sign in with their copied password hash.",
  "Not migrated because Oakportal needs tokens Oakcloud never had: form drafts (FormDraft) and personal contact form links (ContactFormLink). Contact form suggestion dismissals are not carried either.",
  "Connectors: only AI (OpenRouter, Anthropic, OpenAI) and SharePoint connectors are carried, and only when the backup holds the secret unlocked. Google, Mistral and OneDrive connectors, shared connectors with no workspace and deleted connectors are not carried; set them up again in Setup.",
  "Unfinished work is copied as history only: e-signing emails and SharePoint filings still pending or retrying become FAILED_PERMANENT with a note, and signing reminders are switched off on migrated envelopes, so Oakportal sends and uploads nothing on its own because of migrated rows.",
  "The DocumentRevision family (bookkeeping revisions) stays a GAP (D-07).",
];
