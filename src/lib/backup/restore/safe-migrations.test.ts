import { describe, expect, it } from "vitest";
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
});
