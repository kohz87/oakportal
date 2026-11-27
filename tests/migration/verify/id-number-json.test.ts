import { describe, expect, it } from "vitest";
import { AUDIT_SPECS } from "../../../scripts/migration/migrate/modules/audit/audit-specs";
import type { TargetColumn } from "../../../scripts/migration/migrate/engine/target-columns";
import { exitCodeFor } from "../../../scripts/migration/verify/decide/exit-code-for";
import { countRowJsonIdNumbers } from "../../../scripts/migration/verify/table/count-row-json-id-numbers";
import { emptyTableVerification } from "../../../scripts/migration/verify/table/empty-table-verification";
import { idNumberJsonFinding } from "../../../scripts/migration/verify/table/id-number-json-finding";

const col = (name: string, dataType: string): TargetColumn => ({ name, nullable: true, dataType, udtName: dataType, hasDefault: false });

describe("ID numbers in imported JSON (kept as stored, masked on display)", () => {
  it("counts JSON columns that hold an ID number and ignores text columns", () => {
    const cols = new Map([["extractedData", col("extractedData", "jsonb")], ["answers", col("answers", "jsonb")], ["note", col("note", "text")]]);
    const row = { extractedData: { director: { line: "NRIC S8812345D" } }, answers: { name: "Mei Ling Tan" }, note: "S8812345D" };
    expect(countRowJsonIdNumbers(cols, row)).toBe(1);
  });

  it("verify reports one informational warning per table with a count, never a finding that fails", () => {
    const tv = emptyTableVerification("docs", "Document", null, 3);
    expect(idNumberJsonFinding(tv)).toEqual([]);
    tv.idNumberJsonValues = 2;
    const findings = idNumberJsonFinding(tv);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ table: "Document", id: null, kind: "sensitive", note: "2 values hold an ID number; the app masks them on display" });
    expect(JSON.stringify(findings)).not.toMatch(/S\d{7}[A-Z]/);
    expect(exitCodeFor(findings)).toBe(0);
  });

  it("the audit import copies the changes as they are", () => {
    const rule = AUDIT_SPECS[0]!.rules!.find((r) => r.to === "after")!;
    expect(rule.transform).toBeUndefined();
  });
});
