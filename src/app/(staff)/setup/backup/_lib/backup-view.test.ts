import { describe, expect, it } from "vitest";
import { backupRows } from "./backup-rows";
import { formatDateTime } from "@/lib/time/format";
import { formatChange } from "./format-change";
import { humanModelName } from "./human-model-name";
import { recordCount } from "./record-count";
import { scheduleFormValues } from "./schedule-form-values";
import { lastGoodText } from "./last-good-text";
import { nextRunText } from "./next-run-text";

const when = new Date("2026-11-25T16:00:00Z");

describe("backup screen view helpers", () => {
  it("shows a completed backup with its size, counts and status", () => {
    const [row] = backupRows([
      {
        id: "b1",
        name: "Kopi Lane before filing",
        status: "COMPLETED",
        databaseSizeBytes: BigInt(0), totalSizeBytes: BigInt(226 * 1024 * 1024),
        filesCount: 3,
        manifestJson: { models: { Company: 2, Contact: 5 } },
        errorMessage: null,
        createdAt: when,
      },
    ]);
    expect(row).toMatchObject({ statusLabel: "Completed", statusTone: "green", sizeText: "226 MB", records: 7, files: 3, completed: true });
  });

  it("shows a finished backup that left files out in amber, also one made before damaged files were named", () => {
    const row = { id: "b3", name: null, status: "COMPLETED", databaseSizeBytes: BigInt(0), totalSizeBytes: BigInt(9), filesCount: 3, errorMessage: "x", createdAt: when };
    const label = (manifestJson: object) => backupRows([{ ...row, manifestJson }])[0];
    expect(label({ models: {}, missingFiles: [{ storedFileId: "f", key: "k" }] })).toMatchObject({ statusLabel: "Completed, 1 file missing", statusTone: "amber", completed: true });
    expect(label({ models: {}, missingFiles: [{}, {}], missingTemplateFiles: [{}] })).toMatchObject({ statusLabel: "Completed, 3 files missing", statusTone: "amber" });
    expect(label({ models: {}, missingFiles: [] })).toMatchObject({ statusLabel: "Completed", statusTone: "green" });
  });

  it("warns on a finished backup with more records than a restore opens, whenever it was made", () => {
    const row = { id: "b", name: null, status: "COMPLETED", totalSizeBytes: BigInt(9), filesCount: 0, errorMessage: "1 file was missing.", createdAt: when, manifestJson: null };
    const message = (databaseSizeBytes: number, status = "COMPLETED") => backupRows([{ ...row, status, databaseSizeBytes: BigInt(databaseSizeBytes) }])[0].errorMessage;
    const limit = 256 * 1024 * 1024;
    expect(message(limit)).toBe("1 file was missing.");
    expect(message(limit + 1)).toContain("1 file was missing. The records in this backup are larger than the restore limit of 256 MB, so it cannot be restored yet.");
    expect(message(limit + 1, "FAILED")).toBe("1 file was missing.");
  });

  it("says why a backup beyond the number to keep is still there", () => {
    const row = { name: null, status: "COMPLETED", databaseSizeBytes: BigInt(0), totalSizeBytes: BigInt(9), filesCount: 3, errorMessage: null, createdAt: when, manifestJson: null };
    const rows = backupRows([{ ...row, id: "new" }, { ...row, id: "whole" }], "whole");
    expect(rows.map((r) => r.keptText)).toEqual([null, "Kept beyond the number to keep: it is the last backup with every file."]);
  });

  it("names the last good backup, past failed ones", () => {
    const failed = { status: "FAILED", createdAt: new Date("2026-11-26T16:00:00Z") };
    expect(lastGoodText([failed, { status: "COMPLETED", createdAt: when }])).toBe("Last good backup: " + formatDateTime(when) + ".");
    expect(lastGoodText([failed])).toBe("Last good backup: none yet.");
  });

  it("shows a failed backup with its message and no download", () => {
    const [row] = backupRows([
      { id: "b2", name: null, status: "FAILED", databaseSizeBytes: BigInt(0), totalSizeBytes: BigInt(0), filesCount: 0, manifestJson: null, errorMessage: "Disk full", createdAt: when },
    ]);
    expect(row).toMatchObject({ name: "Backup", statusLabel: "Failed", statusTone: "red", errorMessage: "Disk full", completed: false });
  });

  it("counts records from a manifest and reads 0 from anything else", () => {
    expect(recordCount({ models: { A: 1, B: 2 } })).toBe(3);
    expect(recordCount(null)).toBe(0);
    expect(recordCount({ models: "x" })).toBe(0);
  });

  it("reads the saved schedule into the form, or the defaults", () => {
    expect(scheduleFormValues(null)).toMatchObject({ enabled: false, frequency: "DAILY", time: "00:00", keep: 14 });
    expect(scheduleFormValues({ cronPattern: "30 2 * * 0", isEnabled: true, maxBackups: 5 })).toEqual({
      enabled: true,
      frequency: "WEEKLY",
      time: "02:30",
      keep: 5,
    });
  });

  it("says when the next run is, or that the schedule is off", () => {
    expect(nextRunText(false, null)).toBe("Off. Turn it on to back up on a schedule.");
    expect(nextRunText(true, null)).toBe("Off. Turn it on to back up on a schedule.");
  });

  it("turns model names into readable words and signs changes", () => {
    expect(humanModelName("CompanyFormerName")).toBe("Company former name");
    expect(humanModelName("Connector")).toBe("Connector");
    expect(humanModelName("TemplatePartialVersion")).toBe("Template section version");
    expect(formatChange(12)).toBe("+12");
    expect(formatChange(-3)).toBe("-3");
    expect(formatChange(0)).toBe("0");
  });
});
