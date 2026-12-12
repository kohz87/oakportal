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
  nextDeadlineRuleCode: "SG_AGM_DUE",
  nextDeadlineRuleName: "AGM due",
  warnings: [],
  billing: null,
  billingSchedule: "SCHEDULED",
};
const TODAY = "2026-11-27";

describe("toServiceTableRow", () => {
  it("formats the days and builds the links", () => {
    const row = toServiceTableRow(base, { q: "Kopi" }, TODAY);
    expect(row.company).toBe("Kopi Lane Holdings");
    expect(row.next).toBe("AGM, 31 Dec 2026");
    expect(row.start).toBe("1 Apr 2024");
    expect(row.cadence).toBe("Annually");
    expect(row.companyHref).toBe("/companies/c1");
    expect(row.editHref).toBe("/services?q=Kopi&service=s1");
    expect(row.assignOwnerHref).toBe("/services?q=Kopi&service=s1&assign=owner");
  });

  it("says None when no deadline is open and uses the custom cadence label when there is one", () => {
    const row = toServiceTableRow({ ...base, nextDeadlineDay: null, nextDeadlineRuleCode: null, cadence: "CUSTOM", customCadenceLabel: "Every 18 months" }, {}, TODAY);
    expect(row.next).toBe("None");
    expect(row.cadence).toBe("Every 18 months");
  });

  it("says overdue instead of the date once the deadline is past", () => {
    const row = toServiceTableRow({ ...base, nextDeadlineDay: "2026-10-31", nextDeadlineRuleCode: "SG_ANNUAL_RETURN" }, {}, TODAY);
    expect(row.next).toBe("AR overdue");
  });
});
