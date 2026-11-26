import { describe, expect, it } from "vitest";
import { isMyTurn, type TurnRecipient } from "./is-my-turn";

const r = (id: string, order: number | null, group: string | null = null, status = "NOTIFIED"): TurnRecipient => ({
  id, type: "SIGNER", status, signingOrder: order, signingGroup: group, removedAt: null,
});

describe("isMyTurn", () => {
  it("lets every open signer sign in parallel", () => {
    const all = [r("a", 0), r("b", 0)];
    expect(isMyTurn(all, all[1], "PARALLEL")).toBe(true);
  });
  it("waits for the lowest open order when sequential", () => {
    const all = [r("a", 1), r("b", 2)];
    expect(isMyTurn(all, all[0], "SEQUENTIAL")).toBe(true);
    expect(isMyTurn(all, all[1], "SEQUENTIAL")).toBe(false);
  });
  it("moves to the next signer once the first has signed", () => {
    const all = [r("a", 1, null, "SIGNED"), r("b", 2)];
    expect(isMyTurn(all, all[1], "SEQUENTIAL")).toBe(true);
  });
  it("runs groups A before B", () => {
    const all = [r("a", null, "A"), r("b", null, "B")];
    expect(isMyTurn(all, all[0], "MIXED")).toBe(true);
    expect(isMyTurn(all, all[1], "MIXED")).toBe(false);
  });
  it("never lets a signed or declined signer sign again", () => {
    const all = [r("a", 0, null, "SIGNED")];
    expect(isMyTurn(all, all[0], "PARALLEL")).toBe(false);
  });
});
