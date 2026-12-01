import { describe, expect, it } from "vitest";
import { groupDeadlineMatrix, type DeadlineGroupRow } from "@/server/deadlines/group-deadline-matrix";
import { matrixCellView } from "./matrix-cell-view";

const TODAY = "2026-12-01";
const row = (id: string, dueDay: string, extra: Partial<DeadlineGroupRow> = {}): DeadlineGroupRow => ({
  id, companyId: "c1", companyName: "Kopi Lane Holdings Pte. Ltd.", dueDay, status: "OPEN", ownerId: null, ownerName: null,
  ruleCode: "SG_ECI", ruleName: "ECI", servicePaused: false, linkedTask: null, ...extra,
});
const cellOf = (rows: DeadlineGroupRow[]) => groupDeadlineMatrix(rows, TODAY).cells.c1!.SG_ECI!;

describe("matrixCellView", () => {
  it("says how many more open deadlines hide behind the first one", () => {
    const cell = cellOf([row("a", "2026-10-01"), row("b", "2026-11-01"), row("c", "2027-03-01")]);
    expect(matrixCellView(cell)).toMatchObject({ label: "Overdue", tone: "overdue", more: "+2 more open" });
    expect(matrixCellView(cell, true).more).toBe("+2 more match");
  });

  it("has no more for a single deadline or a filed cell", () => {
    expect(matrixCellView(cellOf([row("a", "2027-03-01")])).more).toBeNull();
    expect(matrixCellView(cellOf([row("a", "2026-03-01", { status: "COMPLETED" })]))).toMatchObject({ label: "Filed", more: null });
  });

  it("uses the same words as a table row, including the date to check", () => {
    expect(matrixCellView(cellOf([row("a", "2026-10-01", { periodProvisional: true })])).label).toBe("Overdue · date to check");
    expect(matrixCellView(cellOf([row("a", "2027-03-01", { filingStatusUnconfirmed: true })])).label).toBe("To be confirmed");
    expect(matrixCellView(cellOf([row("a", "2027-03-01")])).label).toBe("Pending filing");
  });
});
