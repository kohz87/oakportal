import { describe, expect, it } from "vitest";
import { sortRows } from "@/lib/sort/sort-rows";
import { serviceSortValue } from "./service-sort-value";
import type { RosterServiceRow } from "./to-service-table-row";

function row(over: Partial<RosterServiceRow>): RosterServiceRow {
  return {
    id: "s", companyId: "c", companyName: "Kopi Lane Holdings", familyName: "Corporate secretarial", serviceName: "Annual compliance", status: "ACTIVE",
    cadence: "ANNUALLY", customCadenceLabel: null, startDay: "2026-01-01", nextDeadlineDay: null, nextDeadlineRuleCode: null, nextDeadlineRuleName: null,
    warnings: [], billing: null, billingSchedule: "NONE", ...over,
  };
}

describe("service sort value", () => {
  it("reads the words the table shows for status and cadence, and days for the date columns", () => {
    const r = row({ status: "PAUSED", cadence: "SEMI_ANNUALLY", nextDeadlineDay: "2026-12-31" });
    expect(serviceSortValue(r, "status")).toBe("Paused");
    expect(serviceSortValue(r, "cadence")).toBe("Semi-annually");
    expect(serviceSortValue(r, "next")).toBe("2026-12-31");
    expect(serviceSortValue(r, "start")).toBe("2026-01-01");
    expect(serviceSortValue(r, "company")).toBe("Kopi Lane Holdings");
    expect(serviceSortValue(r, "family")).toBe("Corporate secretarial");
    expect(serviceSortValue(r, "service")).toBe("Annual compliance");
    expect(serviceSortValue(r, "warnings")).toBeUndefined();
  });

  it("sorts by company name with several companies, in both directions", () => {
    const rows = [row({ id: "k", companyName: "Kopi Lane Holdings" }), row({ id: "a", companyName: "Acacia Trading" }), row({ id: "z", companyName: "Zenith Marine" })];
    expect(sortRows(rows, { key: "company", dir: "asc" }, serviceSortValue).map((r) => r.id)).toEqual(["a", "k", "z"]);
    expect(sortRows(rows, { key: "company", dir: "desc" }, serviceSortValue).map((r) => r.id)).toEqual(["z", "k", "a"]);
  });

  it("sorts status by the words shown (Active, Ended, Paused), not by the stored codes' order", () => {
    const rows = [row({ id: "paused", status: "PAUSED" }), row({ id: "ended", status: "ENDED" }), row({ id: "active", status: "ACTIVE" })];
    expect(sortRows(rows, { key: "status", dir: "asc" }, serviceSortValue).map((r) => r.id)).toEqual(["active", "ended", "paused"]);
    expect(sortRows(rows, { key: "status", dir: "desc" }, serviceSortValue).map((r) => r.id)).toEqual(["paused", "ended", "active"]);
  });

  it("sorts by next deadline with services that have none last, in both directions", () => {
    const rows = [row({ id: "none" }), row({ id: "late", nextDeadlineDay: "2027-03-01" }), row({ id: "soon", nextDeadlineDay: "2026-12-05" })];
    expect(sortRows(rows, { key: "next", dir: "asc" }, serviceSortValue).map((r) => r.id)).toEqual(["soon", "late", "none"]);
    expect(sortRows(rows, { key: "next", dir: "desc" }, serviceSortValue).map((r) => r.id)).toEqual(["late", "soon", "none"]);
  });
});
