import { describe, expect, it } from "vitest";
import type { DuplicatePair } from "./collect-duplicate-pairs";
import { orderPairByMaster } from "./order-pair-by-master";

const pair: DuplicatePair = {
  leftContactId: "a",
  leftName: "Mei Ling Tan",
  leftContactType: "INDIVIDUAL",
  rightContactId: "b",
  rightName: "M. L. Tan",
  rightContactType: "INDIVIDUAL",
  reasons: ["SAME_ID_NUMBER"],
};
const older = new Date("2026-01-01T00:00:00Z");
const newer = new Date("2026-06-01T00:00:00Z");

describe("orderPairByMaster", () => {
  it("keeps the record with more company links", () => {
    const out = orderPairByMaster(pair, { linkCount: 1, createdAt: older }, { linkCount: 3, createdAt: newer });
    expect(out.pair.leftContactId).toBe("b");
    expect(out.pair.rightName).toBe("Mei Ling Tan");
    expect(out.reason).toBe("MORE_LINKS");
  });

  it("on a tie keeps the older record", () => {
    const out = orderPairByMaster(pair, { linkCount: 2, createdAt: newer }, { linkCount: 2, createdAt: older });
    expect(out.pair.leftContactId).toBe("b");
    expect(out.reason).toBe("OLDER");
  });

  it("leaves the order alone when the left record already stays", () => {
    const out = orderPairByMaster(pair, { linkCount: 2, createdAt: older }, { linkCount: 2, createdAt: newer });
    expect(out.pair).toBe(pair);
  });

  it("keeps id order when everything ties", () => {
    const out = orderPairByMaster(pair, { linkCount: 0, createdAt: older }, { linkCount: 0, createdAt: older });
    expect(out.pair.leftContactId).toBe("a");
    expect(out.reason).toBe("ID_ORDER");
  });
});
