import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { backupModelNames } from "../backup-models";
import { SAFE_TO_CROSS, firstUnsafeMigration } from "./safe-migrations";

describe("safe migrations", () => {
  it("lists the vault filed-not-read enum value, so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261201120000_vault_filed_not_read");
    const applied = ["20261201110000_envelope_event_actor", "20261201120000_vault_filed_not_read"];
    expect(firstUnsafeMigration(applied, "20261201110000_envelope_event_actor", "20261201120000_vault_filed_not_read")).toBeNull();
  });

  it("lists the query indexes migration (indexes only), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261201130000_query_indexes");
    const applied = ["20261201120000_vault_filed_not_read", "20261201130000_query_indexes"];
    expect(firstUnsafeMigration(applied, "20261201120000_vault_filed_not_read", "20261201130000_query_indexes")).toBeNull();
  });

  it("lists the agent action receipts migration (a new log table), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261201140000_agent_action_receipts");
    const applied = ["20261201130000_query_indexes", "20261201140000_agent_action_receipts"];
    expect(firstUnsafeMigration(applied, "20261201130000_query_indexes", "20261201140000_agent_action_receipts")).toBeNull();
  });

  it("lists the score job answers migration (nullable columns only), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261201150000_score_job_answers");
    const applied = ["20261201140000_agent_action_receipts", "20261201150000_score_job_answers"];
    expect(firstUnsafeMigration(applied, "20261201140000_agent_action_receipts", "20261201150000_score_job_answers")).toBeNull();
  });

  it("lists the ask score hidden migration (one nullable column), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261201160000_ask_score_hidden");
    const applied = ["20261201150000_score_job_answers", "20261201160000_ask_score_hidden"];
    expect(firstUnsafeMigration(applied, "20261201150000_score_job_answers", "20261201160000_ask_score_hidden")).toBeNull();
  });

  it("lists the Microsoft 365 migration (new tables and nullable columns only), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261208100000_microsoft_365");
    const applied = ["20261201160000_ask_score_hidden", "20261208100000_microsoft_365"];
    expect(firstUnsafeMigration(applied, "20261201160000_ask_score_hidden", "20261208100000_microsoft_365")).toBeNull();
  });

  // Regression: the ACRA sync columns were added without listing the migration, so every older backup was refused as a gap.
  it("lists the ACRA sync migration (columns on models backups no longer carry), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261220090000_acra_sync_state");
    const applied = ["20261218063520_ssic_codes", "20261220090000_acra_sync_state"];
    expect(firstUnsafeMigration(applied, "20261218063520_ssic_codes", "20261220090000_acra_sync_state")).toBeNull();
  });
  it("lists the automations migration (new tables and two enum values), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261221090000_automations");
    const applied = ["20261220090000_acra_sync_state", "20261221090000_automations"];
    expect(firstUnsafeMigration(applied, "20261220090000_acra_sync_state", "20261221090000_automations")).toBeNull();
  });

  it("lists the automations permissions migration (rows of a model backups do not carry), so older backups still restore", () => {
    expect(backupModelNames()).not.toContain("RolePermission");
    expect(SAFE_TO_CROSS).toContain("20261221130000_automations_permissions");
    const applied = ["20261221120000_automation_step_created_at", "20261221130000_automations_permissions"];
    expect(firstUnsafeMigration(applied, "20261221120000_automation_step_created_at", "20261221130000_automations_permissions")).toBeNull();
  });

  it("lists the section settings migration (nullable columns only), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261226000000_section_settings");
    const applied = ["20261225110000_stored_file_hash_index", "20261226000000_section_settings"];
    expect(firstUnsafeMigration(applied, "20261225110000_stored_file_hash_index", "20261226000000_section_settings")).toBeNull();
  });

  it("lists the contact screenings migration (a new table only), so older backups still restore", () => {
    expect(SAFE_TO_CROSS).toContain("20261231000000_contact_screenings");
    const applied = ["20261226000000_section_settings", "20261231000000_contact_screenings"];
    expect(firstUnsafeMigration(applied, "20261226000000_section_settings", "20261231000000_contact_screenings")).toBeNull();
  });

  it("lists the Sentroweb checks migration (new tables only), so older backups still restore", () => {
    const applied = ["20261231000000_contact_screenings", "20261231100000_sentroweb_checks"];
    expect(firstUnsafeMigration(applied, "20261231000000_contact_screenings", "20261231100000_sentroweb_checks")).toBeNull();
  });

  // Regression: two ACRA migrations in a row were added without listing them, and every older backup was refused as a gap (the full test run caught it late).
  // Every migration after the first restorable one must be listed here or named in the unsafe list in the test, so a new one cannot be forgotten.
  it("lists every migration on disk after the oldest restorable one, so a new additive migration is not forgotten", () => {
    const unsafe: string[] = [];
    const onDisk = readdirSync(join(process.cwd(), "prisma", "migrations"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && entry.name > "20261129110000_pipeline_stage_types")
      .map((entry) => entry.name);
    expect(onDisk.length).toBeGreaterThan(20);
    expect(onDisk.filter((name) => !SAFE_TO_CROSS.includes(name) && !unsafe.includes(name))).toEqual([]);
  });
});
