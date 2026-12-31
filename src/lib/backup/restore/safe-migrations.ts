// Migrations a restore may cross: a backup made before one of these still restores, because the migration only adds schema (a
// table or a column with a default, nullable or filled by the restore's upgrade) and changes no existing rows. A migration that
// updates, inserts or deletes rows of a workspace-backup model, or reshapes data, is NOT safe: rows restored from before it would
// silently miss that change, unless the restore makes the same change (replay-migration-row-fixes.ts). So a backup from before any migration missing from this list is refused, naming it.
// EVERY NEW MIGRATION MUST BE ADDED HERE if it is additive (see docs/CONTRACTS.md, restore section). Migrations up to and
// including 20261129110000_pipeline_stage_types are not listed: a backup from before them is not restorable.
// OakcloudImport and BackupSettings are not workspace-backup models, so data fixes to them (oakcloud_import_creators) do not matter.
export const SAFE_TO_CROSS: readonly string[] = [
  "20261129120000_oakcloud_import_importer",
  "20261130130000_save_drafts",
  "20261130150000_saved_conversations",
  "20261130160000_oakcloud_import_created_workspaces",
  "20261130170000_workspace_restoring_since",
  "20261130180000_oakcloud_import_creators",
  "20261201090000_manual_reminder_event",
  "20261201100000_link_resent_event",
  "20261201110000_envelope_event_actor",
  "20261201120000_vault_filed_not_read",
  "20261201130000_query_indexes",
  "20261201140000_agent_action_receipts",
  "20261201150000_score_job_answers",
  "20261201160000_ask_score_hidden",
  "20261208100000_microsoft_365",
  "20261208110000_generated_document_filing",
  "20261212150000_esigning_expiry_days",
  "20261212230000_esigning_review",
  "20261217020000_esigning_pinned_signers",
  "20261218063520_ssic_codes",
  // Nullable or defaulted columns on AcraSyncState and AcraEntity, models that backups no longer carry.
  "20261220090000_acra_sync_state",
  // New automation tables and two added enum values; no existing column changes.
  "20261221090000_automations",
  // A defaulted column on AutomationStepRun.
  "20261221120000_automation_step_created_at",
  // Adds permission rows only. RolePermission is not in a backup and a restore never removes it, so the grants stay whatever the backup's age.
  "20261221130000_automations_permissions",
  // An index on AcraEntity and a nullable column on AcraSyncState, models that backups do not carry.
  "20261222090000_acra_paging",
  // A nullable column and an index on FormSubmission, a model backups carry: older backups have no contactId, so restoring them leaves it empty.
  "20261222100000_form_submission_contact",
  // An index on Proposal only: no column or row changes.
  "20261222230000_proposal_source_index",
  // New tables (versions and directors' fees) and nullable columns: older backups have none, so restoring them leaves those empty.
  "20261223000000_document_sections",
  // A nullable column on envelope recipients (the ID of a signature) and one on envelope documents (goes along to read): older backups have neither, so restoring them leaves both empty, as for envelopes signed before it.
  "20261224000000_signature_ids",
  // A nullable column on FormSubmission (the questions as they were asked): older backups have none, so restoring them leaves it empty and those responses show the form's current wording.
  "20261225100000_form_answer_wording",
  // An index only.
  "20261225110000_stored_file_hash_index",
  // Nullable columns on the sections of the library (their settings, and the heading of a draft): older backups have none, so restoring them leaves them empty, which means as before.
  "20261226000000_section_settings",
  // A new table (screening results of contacts): older backups have none, so restoring them leaves it empty.
  "20261231000000_contact_screenings",
  // Two new tables (checks in Sentroweb): older backups have none, so restoring them leaves both empty.
  "20261231100000_sentroweb_checks",
];

// The first applied migration after the backup's (up to the current one) that is not on the safe list, or null when all are.
export function firstUnsafeMigration(applied: readonly string[], backup: string, current: string): string | null {
  const gap = applied.filter((name) => name > backup && name <= current).sort();
  return gap.find((name) => !SAFE_TO_CROSS.includes(name)) ?? null;
}
