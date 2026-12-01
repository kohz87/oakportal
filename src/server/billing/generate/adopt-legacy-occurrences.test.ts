import { describe, expect, it, vi } from "vitest";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { adoptLegacyOccurrences } from "./adopt-legacy-occurrences";

type Row = {
  id: string; feeLineId: string; billingPeriodKey: string; generationKey: string; scheduleEntryKey: string; status: string;
  cancellationReason: string | null; cancelledById: string | null;
};
const row = (id: string, over: Partial<Row> = {}): Row => ({
  id, feeLineId: "line", billingPeriodKey: "2026-01", generationKey: "schedule-line", scheduleEntryKey: "", status: "OPEN",
  cancellationReason: null, cancelledById: null, ...over,
});
const old = (id: string, over: Partial<Row> = {}) => row(id, { generationKey: "import-run-1", scheduleEntryKey: "entry-7", ...over });
const cancelled = (id: string, over: Partial<Row> = {}) => old(id, { status: "CANCELLED", cancellationReason: "Schedule replaced", ...over });

// The query's own filtering (postpaid rows excluded) is covered by the integration tests; the rows given are what it would return.
function fakeTx(rows: Row[]) {
  const update = vi.fn(async () => ({}));
  const tx = { billingOccurrence: { findMany: vi.fn(async () => rows), update } } as unknown as ScopedTx;
  return { tx, update };
}
const planned = [{ feeLineId: "line", billingPeriodKey: "2026-01" }];

describe("adoptLegacyOccurrences", () => {
  it("rewrites the keys of the one live open row and reports its old keys", async () => {
    const { tx, update } = fakeTx([old("a")]);
    const result = await adoptLegacyOccurrences(tx, planned);
    expect(result.adopted).toEqual([{ id: "a", oldGenerationKey: "import-run-1", oldScheduleEntryKey: "entry-7" }]);
    expect(update).toHaveBeenCalledWith({ where: { id: "a" }, data: { generationKey: "schedule-line", scheduleEntryKey: "" } });
  });

  it("does not touch a billed or waived row and blocks the period", async () => {
    for (const status of ["BILLED", "WAIVED"]) {
      const { tx, update } = fakeTx([old("a", { status })]);
      const result = await adoptLegacyOccurrences(tx, planned);
      expect(result.adopted).toEqual([]);
      expect(result.blocked.has("line|2026-01")).toBe(true);
      expect(update).not.toHaveBeenCalled();
    }
  });

  it("adopts nothing and blocks the period when it has two live rows, or a billed row beside an open one", async () => {
    for (const rows of [[old("a"), old("b")], [old("a", { status: "BILLED" }), old("b")]]) {
      const { tx, update } = fakeTx(rows);
      const result = await adoptLegacyOccurrences(tx, planned);
      expect(result.adopted).toEqual([]);
      expect(result.blocked.has("line|2026-01")).toBe(true);
      expect(update).not.toHaveBeenCalled();
    }
  });

  it("leaves a period alone when a current-key row already exists", async () => {
    const { tx, update } = fakeTx([old("a"), row("b")]);
    const result = await adoptLegacyOccurrences(tx, planned);
    expect(result.adopted).toEqual([]);
    expect(result.blocked.size).toBe(0);
    expect(update).not.toHaveBeenCalled();
  });

  it("adopts the oldest system-cancelled row when every row of the period is cancelled", async () => {
    const { tx, update } = fakeTx([cancelled("a"), cancelled("b")]);
    expect((await adoptLegacyOccurrences(tx, planned)).adopted.map((r) => r.id)).toEqual(["a"]);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("adopts nothing when the cancelled rows were cancelled by a person or for another reason, so a new row is made", async () => {
    const { tx, update } = fakeTx([cancelled("a", { cancelledById: "user" }), cancelled("b", { cancellationReason: "Client asked us to stop" })]);
    const result = await adoptLegacyOccurrences(tx, planned);
    expect(result.adopted).toEqual([]);
    expect(result.blocked.size).toBe(0);
    expect(update).not.toHaveBeenCalled();
  });

  it("prefers the live row over a cancelled one, ignores periods the schedule does not plan, and plans of nothing", async () => {
    const live = fakeTx([cancelled("a"), old("b")]);
    expect((await adoptLegacyOccurrences(live.tx, planned)).adopted.map((r) => r.id)).toEqual(["b"]);
    const other = fakeTx([old("a", { billingPeriodKey: "2025-12" })]);
    expect((await adoptLegacyOccurrences(other.tx, planned)).adopted).toEqual([]);
    expect((await adoptLegacyOccurrences(other.tx, [])).adopted).toEqual([]);
  });
});
