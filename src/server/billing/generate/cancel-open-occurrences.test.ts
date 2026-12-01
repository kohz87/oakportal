import { describe, expect, it, vi } from "vitest";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { cancelOpenOccurrences } from "./cancel-open-occurrences";

describe("cancelOpenOccurrences", () => {
  it("cancels only rows still open and not overridden, with the reason, and no person", async () => {
    const updateMany = vi.fn(async () => ({ count: 2 }));
    const tx = { billingOccurrence: { updateMany } } as unknown as ScopedTx;
    expect(await cancelOpenOccurrences(tx, ["a", "b"], "Because")).toBe(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["a", "b"] }, status: "OPEN", dateOverridden: false, valueOverridden: false },
      data: expect.objectContaining({ status: "CANCELLED", cancellationReason: "Because" }),
    });
  });

  it("does nothing for no ids", async () => {
    const updateMany = vi.fn();
    expect(await cancelOpenOccurrences({ billingOccurrence: { updateMany } } as unknown as ScopedTx, [], "x")).toBe(0);
    expect(updateMany).not.toHaveBeenCalled();
  });
});
