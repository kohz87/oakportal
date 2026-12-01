import { describe, expect, it, vi } from "vitest";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { cancelUnmatchedOccurrences } from "./cancel-unmatched-occurrences";

const WINDOW = { from: "2000-01-01", to: "2999-12-31" };
const DATE = new Date("2999-01-01T00:00:00Z");

type Candidate = { id: string; clientServiceId: string; feeLineId: string; generationKey: string; billingPeriodKey: string };
type Line = { id: string; isActive: boolean; deletedAt: Date | null; billingTiming: "PREPAID" | "POSTPAID"; isIncluded: boolean };

function fakeTx(candidates: Candidate[], lines: Line[], liveServices = ["svc"]) {
  const updateMany = vi.fn(async ({ where }: { where: { id: { in: string[] } } }) => ({ count: where.id.in.length }));
  const tx = {
    billingOccurrence: { findMany: vi.fn(async () => candidates), updateMany },
    clientService: { findMany: vi.fn(async () => liveServices.map((id) => ({ id }))) },
    clientServiceFeeLine: { findMany: vi.fn(async () => lines) },
  } as unknown as ScopedTx;
  return { tx, updateMany };
}

const line = (over: Partial<Line> = {}): Line => ({ id: "line", isActive: true, deletedAt: null, billingTiming: "PREPAID", isIncluded: false, ...over });
const row = (id: string, period: string, generationKey = "schedule-line"): Candidate => ({ id, clientServiceId: "svc", feeLineId: "line", generationKey, billingPeriodKey: period });
const planned = (period: string) => ({ feeLineId: "line", generationKey: "schedule-line", billingPeriodKey: period, calculatedExpectedDate: DATE });

describe("cancelUnmatchedOccurrences", () => {
  it("cancels only the rows the schedule no longer plans, with the reason Schedule replaced", async () => {
    const { tx, updateMany } = fakeTx([row("a", "2999-01"), row("b", "2999-Q1")], [line()]);
    expect(await cancelUnmatchedOccurrences(tx, [planned("2999-Q1")], WINDOW)).toBe(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["a"] }, status: "OPEN", dateOverridden: false, valueOverridden: false },
      data: expect.objectContaining({ status: "CANCELLED", cancellationReason: "Schedule replaced" }),
    });
  });

  it("keeps the postpaid row of a line that is still postpaid, but cancels it once the line is prepaid or included", async () => {
    const postpaid = row("p", "YA2026", "postpaid-line");
    const kept = fakeTx([postpaid], [line({ billingTiming: "POSTPAID" })]);
    expect(await cancelUnmatchedOccurrences(kept.tx, [], WINDOW)).toBe(0);
    const moved = fakeTx([postpaid], [line({ billingTiming: "PREPAID" })]);
    expect(await cancelUnmatchedOccurrences(moved.tx, [], WINDOW)).toBe(1);
    const included = fakeTx([postpaid], [line({ billingTiming: "POSTPAID", isIncluded: true })]);
    expect(await cancelUnmatchedOccurrences(included.tx, [], WINDOW)).toBe(1);
  });

  it("leaves rows of removed lines and ended services to the orphan pass", async () => {
    const removed = fakeTx([row("a", "2999-01")], [line({ isActive: false })]);
    expect(await cancelUnmatchedOccurrences(removed.tx, [], WINDOW)).toBe(0);
    const ended = fakeTx([row("a", "2999-01")], [line()], []);
    expect(await cancelUnmatchedOccurrences(ended.tx, [], WINDOW)).toBe(0);
  });

  it("does nothing when the window is entirely in the past", async () => {
    const { tx, updateMany } = fakeTx([row("a", "2000-01")], [line()]);
    expect(await cancelUnmatchedOccurrences(tx, [], { from: "2000-01-01", to: "2000-12-31" })).toBe(0);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
