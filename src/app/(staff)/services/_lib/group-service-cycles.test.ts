import { describe, expect, it } from "vitest";
import { groupServiceCycles } from "./group-service-cycles";

describe("groupServiceCycles", () => {
  it("counts each period and orders them by first due day", () => {
    const groups = groupServiceCycles([
      { periodKey: "FY2027", status: "OPEN", dueDay: "2027-03-31" },
      { periodKey: "FY2026", status: "COMPLETED", dueDay: "2026-11-30" },
      { periodKey: "FY2026", status: "OPEN", dueDay: "2026-12-15" },
      { periodKey: null, status: "OPEN", dueDay: "2026-12-01" },
    ]);
    expect(groups).toEqual([
      { periodKey: "FY2026", total: 2, open: 1, firstDue: "2026-11-30" },
      { periodKey: "FY2027", total: 1, open: 1, firstDue: "2027-03-31" },
    ]);
  });
});
