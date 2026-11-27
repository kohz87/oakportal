import { describe, expect, it } from "vitest";
import { toServiceTableRow, type RosterServiceRow } from "./to-service-table-row";

const base: RosterServiceRow = {
  id: "s1",
  companyId: "c1",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  familyName: "Corporate Secretarial",
  serviceName: "Corporate Secretarial Services",
  status: "ACTIVE",
  cadence: "ANNUALLY",
  customCadenceLabel: null,
  startDay: "2024-04-01",
  nextDeadlineDay: "2026-12-31",
  warnings: [],
  billing: null,
};

describe("toServiceTableRow", () => {
  it("formats the days and builds the links", () => {
    const row = toServiceTableRow(base, { q: "Kopi" });
    expect(row.next).toBe("31 Dec 2026");
    expect(row.start).toBe("1 Apr 2024");
    expect(row.cadence).toBe("Yearly");
    expect(row.companyHref).toBe("/companies/c1");
    expect(row.editHref).toBe("/services?q=Kopi&service=s1");
  });

  it("shows a dash when no deadline is open and the custom cadence label when there is one", () => {
    const row = toServiceTableRow({ ...base, nextDeadlineDay: null, cadence: "CUSTOM", customCadenceLabel: "Every 18 months" }, {});
    expect(row.next).toBe("—");
    expect(row.cadence).toBe("Every 18 months");
  });
});
