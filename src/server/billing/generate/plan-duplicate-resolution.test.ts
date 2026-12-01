import { describe, expect, it } from "vitest";
import type { DuplicateCandidate, DuplicateGroup } from "./duplicate-occurrence-types";
import { groupDuplicateOccurrences } from "./group-duplicate-occurrences";
import { hasCurrentGenerationKeys } from "./has-current-generation-keys";
import { planDuplicateResolution } from "./plan-duplicate-resolution";

const row = (id: string, over: Partial<DuplicateCandidate> = {}): DuplicateCandidate => ({
  id, workspaceId: "w", feeLineId: "line", billingPeriodKey: "2026-Q1", generationKey: "schedule-line", scheduleEntryKey: "", status: "OPEN",
  dateKey: "2026-01-01", amountCents: "12900", currency: "SGD", dateOverridden: false, valueOverridden: false, ...over,
});
const legacy = (id: string, over: Partial<DuplicateCandidate> = {}) => row(id, { generationKey: "import-run-1", scheduleEntryKey: "entry-7", ...over });
const group = (...rows: DuplicateCandidate[]): DuplicateGroup => ({ workspaceId: "w", feeLineId: "line", billingPeriodKey: "2026-Q1", rows });
const skipReason = (...rows: DuplicateCandidate[]) => {
  const plan = planDuplicateResolution(group(...rows));
  return plan.action === "skip" ? plan.reason : "cancel";
};

describe("hasCurrentGenerationKeys", () => {
  it("compares the exact keys, so a blank entry key with an old generation key is not current", () => {
    expect(hasCurrentGenerationKeys(row("a"))).toBe(true);
    expect(hasCurrentGenerationKeys(row("a", { generationKey: "import-run-1" }))).toBe(false);
    expect(hasCurrentGenerationKeys(row("a", { scheduleEntryKey: "entry-7" }))).toBe(false);
    expect(hasCurrentGenerationKeys(row("a", { generationKey: "schedule-other" }))).toBe(false);
  });
});

describe("groupDuplicateOccurrences", () => {
  it("groups live rows by fee line and period whatever their date or amount, and ignores single rows", () => {
    const groups = groupDuplicateOccurrences([row("a"), legacy("b", { dateKey: "2026-01-09", amountCents: "1" }), row("c", { billingPeriodKey: "2026-Q2" }), row("d", { feeLineId: "other" })]);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.rows.map((r) => r.id)).toEqual(["a", "b"]);
  });
});

describe("planDuplicateResolution", () => {
  it("keeps the current-key row and cancels the others, also when there are three", () => {
    expect(planDuplicateResolution(group(legacy("old"), row("new")))).toEqual({ action: "cancel", keepId: "new", cancelIds: ["old"] });
    expect(planDuplicateResolution(group(legacy("o1"), row("new"), legacy("o2")))).toEqual({ action: "cancel", keepId: "new", cancelIds: ["o1", "o2"] });
  });

  it("skips with the reason for each kind of set that needs a person", () => {
    expect(skipReason(legacy("a", { status: "BILLED" }), row("b"))).toBe("BESIDE_BILLED");
    expect(skipReason(legacy("a", { status: "WAIVED" }), row("b"))).toBe("BESIDE_WAIVED");
    expect(skipReason(legacy("a", { generationKey: "postpaid-line" }), row("b", { generationKey: "postpaid-line" }))).toBe("POSTPAID");
    expect(skipReason(legacy("a", { valueOverridden: true }), row("b"))).toBe("OVERRIDDEN");
    expect(skipReason(legacy("a", { dateOverridden: true }), row("b"))).toBe("OVERRIDDEN");
    expect(skipReason(legacy("a", { dateKey: "2026-02-01" }), row("b"))).toBe("DIFFERENT_DATE");
    expect(skipReason(legacy("a", { amountCents: "1" }), row("b"))).toBe("DIFFERENT_AMOUNT");
    expect(skipReason(legacy("a", { currency: "USD" }), row("b"))).toBe("DIFFERENT_AMOUNT");
    expect(skipReason(legacy("a"), legacy("b"))).toBe("NO_CURRENT_ROW");
    expect(skipReason(row("a"), row("b"))).toBe("MULTIPLE_CURRENT");
  });
});
