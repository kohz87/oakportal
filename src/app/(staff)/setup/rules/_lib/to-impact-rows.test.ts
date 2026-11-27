import { describe, expect, it } from "vitest";
import { toImpactRows } from "./to-impact-rows";

describe("toImpactRows", () => {
  it("formats the period and the due date", () => {
    const rows = toImpactRows(
      [{ id: "d1", companyName: "Harbourline Logistics Pte. Ltd.", periodKey: "FY2025", yearOfAssessment: 2026, dueDay: "2026-11-30", unconfirmed: false }],
      "SG_FORM_C",
    );
    expect(rows).toEqual([{ id: "d1", companyName: "Harbourline Logistics Pte. Ltd.", period: "YA 2026", due: "30 Nov 2026", unconfirmed: false }]);
  });
});
