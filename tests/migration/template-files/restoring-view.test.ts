import { describe, expect, it } from "vitest";
import type { OakcloudImportRow } from "@/server/migration-import/record/import-record-types";
import { toImportView } from "@/server/migration-import/record/to-import-view";
import { TEMPLATE_FILES_RUNNING_NOTE } from "@/server/migration-import/template-files/template-files-note";

function row(notes: string[], updatedAt: Date): OakcloudImportRow {
  return { id: "i1", status: "DONE", fileName: "Kopi Lane.oakbackup", sizeBytes: BigInt(100), sha256: "a".repeat(64), storedPath: "imports/x", runNotes: notes, updatedAt, createdAt: new Date(), startedAt: null, finishedAt: null, errorCode: null, progressJson: null, dryRunReport: null, finalReport: null } as unknown as OakcloudImportRow;
}

describe("toImportView restoring flag", () => {
  it("is on while a recent running line is on the row, and the line is not shown as a note", () => {
    const view = toImportView(row([TEMPLATE_FILES_RUNNING_NOTE, "Other note"], new Date()));
    expect(view.restoring).toBe(true);
    expect(view.notes).toEqual(["Other note"]);
  });

  it("is off for a running line left by a restore that was cut short long ago, and when there is none", () => {
    expect(toImportView(row([TEMPLATE_FILES_RUNNING_NOTE], new Date(Date.now() - 3 * 60 * 60 * 1000))).restoring).toBe(false);
    expect(toImportView(row(["Template files: 1 used (1 restored)."], new Date())).restoring).toBe(false);
  });
});
