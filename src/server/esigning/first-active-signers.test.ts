import { describe, expect, it } from "vitest";
import { firstActiveSignerIds, type ActivationCandidate } from "./first-active-signers";

const people: ActivationCandidate[] = [
  { id: "a", type: "SIGNER", signingOrder: 1, signingGroup: "B" },
  { id: "b", type: "SIGNER", signingOrder: 2, signingGroup: "A" },
  { id: "c", type: "SIGNER", signingOrder: 2, signingGroup: "A" },
  { id: "cc", type: "CC", signingOrder: null, signingGroup: null },
];

describe("firstActiveSignerIds", () => {
  it("gives every signer a link in parallel, and never a CC recipient", () => {
    expect(firstActiveSignerIds("PARALLEL", people)).toEqual(["a", "b", "c"]);
  });

  it("gives only the lowest step in sequential order", () => {
    expect(firstActiveSignerIds("SEQUENTIAL", people)).toEqual(["a"]);
    expect(firstActiveSignerIds("SEQUENTIAL", people.slice(1))).toEqual(["b", "c"]);
  });

  it("gives the first group that has signers in mixed order, in group order A to D", () => {
    expect(firstActiveSignerIds("MIXED", people)).toEqual(["b", "c"]);
    expect(firstActiveSignerIds("MIXED", [{ id: "x", type: "SIGNER", signingOrder: 3, signingGroup: "D" }])).toEqual(["x"]);
  });

  it("gives nobody a link when there are no signers to place", () => {
    expect(firstActiveSignerIds("SEQUENTIAL", [{ id: "cc", type: "CC", signingOrder: null, signingGroup: null }])).toEqual([]);
  });
});
