import { describe, expect, it } from "vitest";
import { backupRows } from "./backup-rows";
import { formatChange } from "./format-change";
import { humanModelName } from "./human-model-name";
import { recordCount } from "./record-count";
import { scheduleFormValues } from "./schedule-form-values";
import { nextRunText } from "./next-run-text";
import { restoreOptions } from "./restore-options";

const when = new Date("2026-11-25T16:00:00Z");

describe("backup screen view helpers", () => {
  it("shows a completed backup with its size, counts and status", () => {
    const [row] = backupRows([
      {
        id: "b1",
        name: "Kopi Lane before filing",
        status: "COMPLETED",
        totalSizeBytes: BigInt(226 * 1024 * 1024),
        filesCount: 3,
        manifestJson: { models: { Company: 2, Contact: 5 } },
        errorMessage: null,
        createdAt: when,
      },
    ]);
    expect(row).toMatchObject({ statusLabel: "Completed", statusTone: "green", sizeText: "226 MB", records: 7, files: 3, completed: true });
  });

  it("shows a failed backup with its message and no download", () => {
    const [row] = backupRows([
      { id: "b2", name: null, status: "FAILED", totalSizeBytes: BigInt(0), filesCount: 0, manifestJson: null, errorMessage: "Disk full", createdAt: when },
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

  it("offers only completed backups to preview", () => {
    const options = restoreOptions([
      { id: "a", name: "One", status: "COMPLETED", createdAt: when },
      { id: "b", name: "Two", status: "FAILED", createdAt: when },
    ]);
    expect(options.map((option) => option.value)).toEqual(["a"]);
  });

  it("turns model names into readable words and signs changes", () => {
    expect(humanModelName("CompanyFormerName")).toBe("Company former name");
    expect(humanModelName("Connector")).toBe("Connector");
    expect(formatChange(12)).toBe("+12");
    expect(formatChange(-3)).toBe("-3");
    expect(formatChange(0)).toBe("0");
  });
});
