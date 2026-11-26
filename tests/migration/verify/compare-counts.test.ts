import { describe, expect, it } from "vitest";
import { compareCounts } from "../../../scripts/migration/verify/compare/compare-counts";
import { emptyTableVerification } from "../../../scripts/migration/verify/table/empty-table-verification";
import type { ReportExpectation } from "../../../scripts/migration/verify/types";

const expectation: ReportExpectation = { read: 10, written: 8, skipped: 2, reasons: {}, reportFile: "r.json", rowWarnings: [] };

function tableWith(overrides: Partial<ReturnType<typeof emptyTableVerification>>, exp: ReportExpectation | null = expectation) {
  const tv = emptyTableVerification("crm", "Contact", exp, 10);
  return Object.assign(tv, { verifiedWritable: 8, verifiedSkipped: 2, matched: 8, workspaceRows: 8 }, overrides);
}

describe("compareCounts", () => {
  it("passes when the source, the mapping and the workspace agree with the report", () => {
    expect(compareCounts(tableWith({}))).toEqual([]);
  });

  it("reports a table with no report as no-report", () => {
    const findings = compareCounts(tableWith({}, null));
    expect(findings.map((f) => f.kind)).toEqual(["no-report"]);
  });

  it("reports source drift and a changed write count", () => {
    const kinds = compareCounts(tableWith({ sourceRead: 11, verifiedWritable: 7 })).map((f) => f.kind);
    expect(kinds).toEqual(["source-drift", "count"]);
  });

  it("lists workspace rows beyond the matched ones as informational", () => {
    const findings = compareCounts(tableWith({ workspaceRows: 9 }));
    expect(findings.map((f) => f.kind)).toEqual(["extra-in-target"]);
  });
});
