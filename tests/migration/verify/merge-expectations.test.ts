import { describe, expect, it } from "vitest";
import { mergeExpectations } from "../../../scripts/migration/verify/reports/merge-expectations";
import type { ReportEntry, SavedReport } from "../../../scripts/migration/verify/types";

const TENANT = "fx_tenant_01";

function report(overrides: Partial<SavedReport>, contactWritten: number): SavedReport {
  return {
    dryRun: false,
    workspace: { slug: "migration-test", id: TENANT, created: false },
    sourceTenantId: TENANT,
    modules: [{ module: "crm", tables: { Contact: { read: 10, written: contactWritten, skipped: 0, reasons: {} } } }],
    warnings: [],
    ...overrides,
  };
}

describe("mergeExpectations", () => {
  it("takes each table from the newest usable report", () => {
    const entries: ReportEntry[] = [
      { file: "new.json", report: report({}, 9) },
      { file: "old.json", report: report({}, 7) },
    ];
    const map = mergeExpectations(entries, "migration-test", TENANT);
    expect(map.get("Contact")?.written).toBe(9);
    expect(map.get("Contact")?.reportFile).toBe("new.json");
  });

  it("never uses a dry run or a report of another workspace or tenant", () => {
    const entries: ReportEntry[] = [
      { file: "dry.json", report: report({ dryRun: true }, 99) },
      { file: "other-ws.json", report: report({ workspace: { slug: "other", id: TENANT, created: false } }, 98) },
      { file: "other-tenant.json", report: report({ sourceTenantId: "fx_tenant_02" }, 97) },
      { file: "ok.json", report: report({}, 5) },
    ];
    const map = mergeExpectations(entries, "migration-test", TENANT);
    expect(map.get("Contact")?.written).toBe(5);
  });

  it("returns no entry for a table no usable report has", () => {
    expect(mergeExpectations([], "migration-test", TENANT).get("Contact")).toBeUndefined();
  });

  it("keeps row-level warnings only", () => {
    const withWarnings = report({
      warnings: [
        { module: "crm", table: "Contact", sourceId: "fx_ct_02", message: "duplicate of an earlier row" },
        { module: "crm", table: "Contact", sourceId: null, message: "no source column for: x (left empty)" },
      ],
    }, 10);
    const map = mergeExpectations([{ file: "w.json", report: withWarnings }], "migration-test", TENANT);
    expect(map.get("Contact")?.rowWarnings).toEqual([{ sourceId: "fx_ct_02", message: "duplicate of an earlier row" }]);
  });
});
