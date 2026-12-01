import { describe, expect, it } from "vitest";
import { deadlineSortValue } from "./deadline-sort-value";

const row = { companyName: "Zeta Pte. Ltd.", ruleCode: "SG_ECI", ruleName: "ECI", milestoneKey: "FILE", periodKey: "FY2025", dueDay: "2026-12-01", status: "OPEN", timing: "UPCOMING" };

describe("deadlineSortValue", () => {
  it("reads the plain columns", () => {
    expect(deadlineSortValue(row, "company")).toBe("zeta pte. ltd.");
    expect(deadlineSortValue(row, "deadline")).toBe("SG_ECI");
    expect(deadlineSortValue(row, "period")).toBe("FY2025");
    expect(deadlineSortValue(row, "due")).toBe("2026-12-01");
  });

  it("falls back to the rule name, then the milestone, for the filing", () => {
    expect(deadlineSortValue({ ...row, ruleCode: null }, "deadline")).toBe("ECI");
    expect(deadlineSortValue({ ...row, ruleCode: null, ruleName: null }, "deadline")).toBe("FILE");
  });

  it("ranks the status by urgency", () => {
    const rank = (changes: object) => deadlineSortValue({ ...row, ...changes }, "status");
    expect(rank({ timing: "OVERDUE", periodProvisional: true })).toBe(0);
    expect(rank({ timing: "DUE_TODAY" })).toBe(1);
    expect(rank({})).toBe(2);
    expect(rank({ filingStatusUnconfirmed: true })).toBe(3);
    expect(rank({ status: "COMPLETED", timing: null })).toBe(4);
    expect(rank({ status: "WAIVED", timing: null })).toBe(5);
    expect(rank({ status: "CANCELLED", timing: null })).toBe(6);
  });
});
