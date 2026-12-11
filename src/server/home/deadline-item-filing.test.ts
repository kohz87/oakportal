import { describe, expect, it, vi } from "vitest";

const { row } = vi.hoisted(() => ({
  row: {
    id: "d1",
    companyId: "c1",
    companyName: "Kopi Lane Holdings Pte. Ltd.",
    ruleName: "Annual general meeting (AGM)",
    ruleCode: "SG_AGM",
    periodKey: "FY2025",
    serviceName: "Corporate Secretarial Services",
    dueDay: "2026-06-30",
    periodProvisional: false,
    filingStatusUnconfirmed: false,
    filingResponsibility: null,
  },
}));

vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => true }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ deadlineOccurrence: { count: async () => 1, findMany: async () => [] } }) }));
vi.mock("@/server/deadlines/assemble-deadline-rows", () => ({ assembleDeadlineRows: async () => [row] }));

import { deadlineRowText } from "@/app/(staff)/_home/deadline-row-text";
import { makeHomeClock } from "./home-clock";
import { loadOverdueDeadlineItems } from "./load-overdue-deadline-items";
import { loadWeekDeadlineItems } from "./load-week-deadline-items";

// Home deadline rows carry their filing, and the title keeps company first (the hero splits on it).
describe("Home deadline items carry the filing", () => {
  const clock = makeHomeClock(new Date("2026-12-12T04:00:00Z"));
  const filing = { rule: "Annual general meeting (AGM)", periodKey: "FY2025", ruleCode: "SG_AGM" };

  it("gives an overdue deadline its filing and the company-first title", async () => {
    const { items } = await loadOverdueDeadlineItems({} as never, clock);
    expect(items[0].filing).toEqual(filing);
    expect(items[0].title).toBe("Kopi Lane Holdings Pte. Ltd. · Annual general meeting (AGM)");
    expect(deadlineRowText(items[0])!.context).toContain("30 Jun 2026");
  });

  it("gives a deadline due this week its filing and the company-first title", async () => {
    const { items } = await loadWeekDeadlineItems({} as never, clock, null);
    expect(items[0].filing).toEqual(filing);
    expect(items[0].title).toBe("Kopi Lane Holdings Pte. Ltd. · Annual general meeting (AGM)");
    expect(deadlineRowText(items[0])!.context).toContain("30 Jun 2026");
  });
});
