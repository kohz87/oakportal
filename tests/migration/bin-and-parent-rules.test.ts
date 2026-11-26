import { describe, expect, it } from "vitest";
import type { TableCounts } from "../../scripts/migration/migrate/context/types";
import { describeWriteError } from "../../scripts/migration/migrate/engine/describe-write-error";
import { lacksParentInTenant } from "../../scripts/migration/migrate/engine/lacks-parent-in-tenant";
import { moveToBin } from "../../scripts/migration/migrate/engine/move-to-bin";
import { noteBinned } from "../../scripts/migration/migrate/engine/note-binned";
import type { TargetColumn } from "../../scripts/migration/migrate/engine/target-columns";
import type { TableSpec } from "../../scripts/migration/migrate/engine/types";

const col = (name: string): TargetColumn => ({ name, dataType: "timestamp without time zone", udtName: "timestamp", nullable: true, hasDefault: false });
const cols = new Map([["deletedAt", col("deletedAt")]]);
const runAt = new Date("2026-12-01T00:00:00Z");

describe("moveToBin (S3)", () => {
  it("sets deletedAt to the run time and returns the original time", () => {
    const data: Record<string, unknown> = { deletedAt: new Date("2025-01-01T00:00:00Z") };
    expect(moveToBin(data, cols, runAt)?.toISOString()).toBe("2025-01-01T00:00:00.000Z");
    expect(data.deletedAt).toBe(runAt);
  });
  it("leaves live rows and models without deletedAt alone", () => {
    const live: Record<string, unknown> = { deletedAt: null };
    expect(moveToBin(live, cols, runAt)).toBeNull();
    expect(live.deletedAt).toBeNull();
    const other: Record<string, unknown> = { deletedAt: new Date() };
    expect(moveToBin(other, new Map(), runAt)).toBeNull();
  });
});

describe("noteBinned", () => {
  it("counts rows and keeps the earliest and latest original times", () => {
    const counts: TableCounts = { read: 0, written: 0, skipped: 0, reasons: {} };
    noteBinned(counts, new Date("2025-03-01T00:00:00Z"));
    noteBinned(counts, new Date("2024-01-01T00:00:00Z"));
    noteBinned(counts, new Date("2025-06-01T00:00:00Z"));
    expect(counts.binned).toEqual({ count: 3, earliest: "2024-01-01T00:00:00.000Z", latest: "2025-06-01T00:00:00.000Z" });
  });
});

describe("lacksParentInTenant (S5)", () => {
  const all = { scope: "all" } as TableSpec;
  it("skips an all-scope row when no parent resolved", () => {
    expect(lacksParentInTenant(all, { companyId: null, contactId: null }, ["companyId", "contactId"])).toBe(true);
    expect(lacksParentInTenant(all, { companyId: "c1", contactId: null }, ["companyId", "contactId"])).toBe(false);
  });
  it("never skips tenant-scoped tables or tables with no parent fields", () => {
    expect(lacksParentInTenant({ scope: "tenant" } as TableSpec, { companyId: null }, ["companyId"])).toBe(false);
    expect(lacksParentInTenant(all, {}, [])).toBe(false);
  });
});

describe("describeWriteError (N9)", () => {
  it("prints the code and field names, never the message", () => {
    const err = Object.assign(new Error("Unique constraint failed on email = mei.ling@example.test"), {
      code: "P2002",
      meta: { target: ["email", "workspaceId"] },
    });
    const text = describeWriteError(err);
    expect(text).toBe("P2002 (fields: email, workspaceId)");
    expect(text).not.toContain("example.test");
  });
  it("ignores meta values that are not field names", () => {
    expect(describeWriteError(Object.assign(new Error("x"), { code: "P2003", meta: { field_name: "a value with spaces@x.test" } }))).toBe("P2003");
    expect(describeWriteError(new Error("boom"))).toBe("unknown");
  });
});
