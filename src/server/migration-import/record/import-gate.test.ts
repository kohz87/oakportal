import { describe, expect, it } from "vitest";
import type { OakcloudImportRow } from "./import-record-types";
import { importGate } from "./import-gate";
import { previewGateReason } from "./preview-gate-reason";
import { toImportView } from "./to-import-view";

const CLEAN = { blockers: [], schemaCheck: { ok: true } };

function row(overrides: Partial<OakcloudImportRow>): OakcloudImportRow {
  return {
    id: "c1",
    status: "PREVIEWED",
    fileName: "Kopi-Lane.oakbackup",
    sizeBytes: BigInt(1536 * 1024 * 1024),
    storedPath: "imports/c1.oakbackup",
    sha256: "ab".repeat(32),
    startedById: "u1",
    startedInWorkspaceId: "w1",
    progressJson: null,
    dryRunReport: CLEAN,
    finalReport: null,
    errorCode: null,
    startedAt: null,
    finishedAt: null,
    createdAt: new Date("2026-11-27T00:00:00Z"),
    updatedAt: new Date("2026-11-27T00:00:00Z"),
    ...overrides,
  } as OakcloudImportRow;
}

describe("import gates", () => {
  it("allows a preview of a row with a file and refuses a running or finished one", () => {
    expect(previewGateReason(row({ status: "UPLOADED", dryRunReport: null }))).toBeNull();
    expect(previewGateReason(row({ storedPath: null }))).toContain("no file");
    expect(previewGateReason(row({ status: "PREVIEWING" }))).toContain("already running");
    expect(previewGateReason(row({ status: "DONE" }))).toContain("already finished");
  });

  it("allows the import only after a preview with no blockers and a passed schema check", () => {
    expect(importGate(row({})).ok).toBe(true);
    expect(importGate(row({ status: "DONE" })).ok).toBe(true);
    expect(importGate(row({ status: "UPLOADED", dryRunReport: null })).ok).toBe(false);
    expect(importGate(row({ dryRunReport: { blockers: ["Workspace slug clash"], schemaCheck: { ok: true } } }))).toEqual({
      ok: false,
      reason: "The preview has blockers. Fix them in Oakcloud, then upload a new backup.",
    });
    expect(importGate(row({ dryRunReport: { blockers: [], schemaCheck: { ok: false } } })).ok).toBe(false);
    expect(importGate(row({ storedPath: null })).ok).toBe(false);
    expect(importGate(row({ dryRunReport: { blockers: "none" } })).ok).toBe(false);
  });

  it("builds a view with a size text, a short hash and no path", () => {
    const view = toImportView(row({}));
    expect(view.sizeText).toBe("1.5 GB");
    expect(view.sha256Short).toBe("abababababab");
    expect(view.hasFile).toBe(true);
    expect(view.importBlockedReason).toBeNull();
    expect(JSON.stringify(view)).not.toContain("imports/c1");
  });
});
