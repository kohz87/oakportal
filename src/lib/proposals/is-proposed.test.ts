import { describe, expect, it } from "vitest";
import { isProposed } from "./is-proposed";

describe("isProposed", () => {
  it("is true only for the proposed shape", () => {
    expect(isProposed({ kind: "proposed", proposalId: "p1" })).toBe(true);
    expect(isProposed({ kind: "done", value: 1 })).toBe(false);
    expect(isProposed({ id: "p1", resource: "tasks", changes: {} })).toBe(false);
    expect(isProposed({ kind: "proposed" })).toBe(false);
    expect(isProposed(null)).toBe(false);
    expect(isProposed("proposed")).toBe(false);
  });
});
