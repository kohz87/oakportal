import { describe, expect, it } from "vitest";
import { replayMigrationRowFixes } from "./replay-migration-row-fixes";
import { SAFE_TO_CROSS } from "./safe-migrations";

const BEFORE = "20261212150000_esigning_expiry_days";
const AT = "20261212230000_esigning_review";

const envelopes = () => ({
  EsigningEnvelope: [
    { id: "out-off", status: "SENT", reminderFrequencyDays: null, expiryWarningDays: 3 },
    { id: "part-off", status: "IN_PROGRESS", expiryWarningDays: 3 },
    { id: "out-on", status: "SENT", reminderFrequencyDays: 5, expiryWarningDays: 3 },
    { id: "draft", status: "DRAFT", reminderFrequencyDays: null, expiryWarningDays: 3 },
    { id: "done", status: "COMPLETED", reminderFrequencyDays: null, expiryWarningDays: 3 },
  ],
});
const warnings = (rows: ReturnType<typeof envelopes>) => rows.EsigningEnvelope.map((row) => row.expiryWarningDays);

describe("replayMigrationRowFixes", () => {
  it("switches the expiry reminder off on drafts and envelopes out with regular reminders off, as the migration did", () => {
    const rows = envelopes();
    replayMigrationRowFixes(rows, BEFORE);
    expect(warnings(rows)).toEqual([null, null, 3, null, 3]);
  });

  it("leaves a backup from that migration or later, or with no migration, as it is", () => {
    for (const migration of [AT, "20991231000000_later", null]) {
      const rows = envelopes();
      replayMigrationRowFixes(rows, migration);
      expect(warnings(rows)).toEqual([3, 3, 3, 3, 3]);
    }
  });

  it("copes with a backup without envelopes, and the migration is on the safe list", () => {
    expect(() => replayMigrationRowFixes({}, BEFORE)).not.toThrow();
    expect(SAFE_TO_CROSS).toContain(AT);
  });
});
