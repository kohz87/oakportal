import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { PREPAID_SCHEDULE_ENTRY_KEY, POSTPAID_GENERATION_PREFIX, SCHEDULE_GENERATION_PREFIX } from "./billing-constants";
import type { DuplicateCandidate } from "./generate/duplicate-occurrence-types";
import { planDuplicateResolution } from "./generate/plan-duplicate-resolution";
import { deferOccurrenceSchema } from "./schemas";

// Regression properties for the "no duplicate charges" repair and for Defer: the repair may only cancel extra open copies of a clean
// group and must always keep exactly one current row; a billed or waived row is never touched; Defer only moves a date forward.
const FEE_LINE = "fee1";
const current = { generationKey: SCHEDULE_GENERATION_PREFIX + FEE_LINE, scheduleEntryKey: PREPAID_SCHEDULE_ENTRY_KEY };
const old = { generationKey: "legacy-1", scheduleEntryKey: "" };

function row(id: number, over: Partial<DuplicateCandidate>): DuplicateCandidate {
  return { id: "o" + id, workspaceId: "w", feeLineId: FEE_LINE, billingPeriodKey: "2026-12", ...old, status: "OPEN", dateKey: "2026-12-01", amountCents: "5000", currency: "SGD", dateOverridden: false, valueOverridden: false, ...over };
}
const status = fc.constantFrom("OPEN", "OPEN", "OPEN", "BILLED", "WAIVED") as fc.Arbitrary<DuplicateCandidate["status"]>;
const anyRow = fc.record({
  status,
  keys: fc.constantFrom(current, old, { generationKey: POSTPAID_GENERATION_PREFIX + FEE_LINE, scheduleEntryKey: "" }),
  dateKey: fc.constantFrom("2026-12-01", "2026-12-02"),
  amountCents: fc.constantFrom("5000", "6000"),
  dateOverridden: fc.boolean(),
});
const group = fc.array(anyRow, { minLength: 2, maxLength: 6 }).map((rows) => ({
  workspaceId: "w",
  feeLineId: FEE_LINE,
  billingPeriodKey: "2026-12",
  rows: rows.map((r, i) => row(i, { status: r.status, ...r.keys, dateKey: r.dateKey, amountCents: r.amountCents, dateOverridden: r.dateOverridden })),
}));

describe("planDuplicateResolution", () => {
  it("never cancels anything in a group that has a billed or waived row, or a postpaid, overridden or differing row", () => {
    fc.assert(
      fc.property(group, (g) => {
        const plan = planDuplicateResolution(g);
        const dirty =
          g.rows.some((r) => r.status !== "OPEN" || r.generationKey.startsWith(POSTPAID_GENERATION_PREFIX) || r.dateOverridden) ||
          new Set(g.rows.map((r) => r.dateKey)).size > 1 ||
          new Set(g.rows.map((r) => r.amountCents)).size > 1;
        if (dirty) expect(plan.action).toBe("skip");
      }),
      { numRuns: 300 },
    );
  });
  it("when it cancels, it keeps exactly one current row and cancels only the others, all of them open", () => {
    fc.assert(
      fc.property(group, (g) => {
        const plan = planDuplicateResolution(g);
        if (plan.action !== "cancel") return;
        const byId = new Map(g.rows.map((r) => [r.id, r]));
        expect(byId.get(plan.keepId)?.generationKey).toBe(current.generationKey);
        expect(plan.cancelIds).not.toContain(plan.keepId);
        expect([...plan.cancelIds, plan.keepId].sort()).toEqual(g.rows.map((r) => r.id).sort());
        for (const id of plan.cancelIds) expect(byId.get(id)?.status).toBe("OPEN");
        expect(g.rows.filter((r) => r.generationKey === current.generationKey).length).toBe(1);
      }),
      { numRuns: 300 },
    );
  });
  it("a clean pair of open copies with one current row is cancelled down to that row", () => {
    fc.assert(
      fc.property(fc.boolean(), (currentFirst) => {
        const rows = currentFirst ? [row(1, current), row(2, {})] : [row(1, {}), row(2, current)];
        const plan = planDuplicateResolution({ workspaceId: "w", feeLineId: FEE_LINE, billingPeriodKey: "2026-12", rows });
        expect(plan).toEqual({ action: "cancel", keepId: currentFirst ? "o1" : "o2", cancelIds: [currentFirst ? "o2" : "o1"] });
      }),
    );
  });
});

describe("deferOccurrenceSchema", () => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  it("accepts a date after today and refuses today or any earlier day, whatever the distance", () => {
    fc.assert(
      fc.property(fc.oneof(fc.integer({ min: -400, max: 400 }), fc.constantFrom(-1, 0, 1)), (offset) => {
        const now = Date.now();
        const date = singaporeDayKey(new Date(now + offset * DAY_MS));
        const ok = deferOccurrenceSchema.safeParse({ id: "o1", date, reason: "Client asked to wait" }).success;
        // The check itself reads the clock again: allow the one case where midnight passed between the two reads.
        const today = singaporeDayKey(new Date());
        expect(ok).toBe(date > today);
      }),
      { numRuns: 120 },
    );
  });
});
