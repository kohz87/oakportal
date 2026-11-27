import { describe, expect, it } from "vitest";
import { describeSkipReasons } from "../../scripts/migration/migrate/import/describe-skip-reasons";
import { optionalWhenMissing } from "../../scripts/migration/migrate/engine/optional-when-missing";
import { scrubJsonColumns } from "../../scripts/migration/migrate/engine/scrub-json-columns";
import { summarizeModuleWarnings } from "../../scripts/migration/migrate/import/summarize-module-warnings";
import { parseRepairArgs } from "../../scripts/migration/repair/parse-repair-args";
import type { TargetColumn } from "../../scripts/migration/migrate/engine/target-columns";
import type { TableSpec } from "../../scripts/migration/migrate/engine/types";

const col = (name: string, nullable: boolean, dataType = "text"): TargetColumn => ({ name, nullable, dataType, udtName: dataType, hasDefault: false });
const spec = { target: "Document" } as unknown as TableSpec;

describe("skip reasons in the report", () => {
  it("lists each table that skipped rows with its reasons and counts", () => {
    const lines = describeSkipReasons({
      module: "docs", read: 5, written: 3, skipped: 2, warnings: [],
      tables: { Document: { read: 5, written: 3, skipped: 2, reasons: { "parent User was not migrated": 2 } }, Company: { read: 1, written: 1, skipped: 0, reasons: {} } },
    });
    expect(lines).toEqual(["Document: skipped 2 of 5 (parent User was not migrated: 2)"]);
  });

  it("prints a table-less warning without a prefix", () => {
    const line = summarizeModuleWarnings({ module: "audit", read: 0, written: 0, skipped: 0, tables: {}, warnings: [{ module: "audit", table: "", sourceId: null, message: "New in Oakportal, left empty: Company.stage" }] });
    expect(line).toEqual(["New in Oakportal, left empty: Company.stage"]);
  });
});

describe("optional links", () => {
  it("clear a nullable link to a person or to the table's own earlier row, never a required one", () => {
    const cols = new Map([["uploadedById", col("uploadedById", true)], ["fileId", col("fileId", false)], ["previousVersionId", col("previousVersionId", true)]]);
    expect(optionalWhenMissing(spec, cols, "uploadedById", "User")).toBe(true);
    expect(optionalWhenMissing(spec, cols, "previousVersionId", "Document")).toBe(true);
    expect(optionalWhenMissing(spec, cols, "fileId", "StoredFile")).toBe(false);
    expect(optionalWhenMissing(spec, cols, "uploadedById", "Company")).toBe(false);
  });
});

describe("JSON columns are scrubbed (S6)", () => {
  it("drops ID-number keys and masks NRIC/FIN-shaped text in json columns only", () => {
    const cols = new Map([["extractedData", col("extractedData", true, "jsonb")], ["note", col("note", true)]]);
    const data: Record<string, unknown> = { extractedData: { name: "Kopi Lane", director: { identificationNumber: "S8812345D", line: "NRIC S8812345D" } }, note: "S8812345D" };
    scrubJsonColumns(data, cols);
    expect(data.extractedData).toEqual({ name: "Kopi Lane", director: { line: "NRIC [masked]" } });
    expect(data.note).toBe("S8812345D");
  });
});

describe("the repair script's arguments", () => {
  it("needs a workspace, and --yes unless it is a dry run", () => {
    expect(() => parseRepairArgs(["--dry-run"])).toThrow(/--workspace/);
    expect(() => parseRepairArgs(["--workspace", "kopi-lane"])).toThrow(/--dry-run first/);
    expect(parseRepairArgs(["--workspace=kopi-lane", "--dry-run"])).toEqual({ workspaceSlug: "kopi-lane", dryRun: true, yes: false });
    expect(parseRepairArgs(["--workspace", "kopi-lane", "--yes"]).yes).toBe(true);
  });
});
