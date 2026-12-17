import { describe, expect, it } from "vitest";
import { legacyAnswersToPicks } from "./legacy-answers-to-picks";
import type { Party } from "./party-types";

const PARTIES: Party[] = [
  { key: "officer:o1", name: "ZZ UX TEST Hal", roles: [], sources: ["officers"], corporate: false },
  { key: "contact:c5", name: "ZZ UX TEST Ivy", roles: [], sources: ["officers"], corporate: false },
  { key: "contact:c6", name: "ZZ UX TEST Ivy", roles: [], sources: ["shareholders"], corporate: false },
];

describe("legacyAnswersToPicks", () => {
  it("moves a name to its key and picks it when included", () => {
    const result = legacyAnswersToPicks({ "zz ux test hal": { "@include": "yes", shares: "100" } }, PARTIES);
    expect(result.picks).toEqual(["officer:o1"]);
    expect(result.answers).toEqual({ "officer:o1": { shares: "100" } });
  });

  it("does not pick a person who is not included", () => {
    const result = legacyAnswersToPicks({ "ZZ UX TEST Hal": { "@include": "no" } }, PARTIES);
    expect(result.picks).toEqual([]);
    expect(result.answers).toEqual({ "officer:o1": {} });
  });

  it("drops a name that matches nobody or two people", () => {
    const result = legacyAnswersToPicks({ "ZZ UX TEST Nobody": { "@include": "yes" }, "ZZ UX TEST Ivy": { "@include": "yes" } }, PARTIES);
    expect(result).toEqual({ picks: [], answers: {} });
  });

  it("keeps a key that already holds a colon", () => {
    const result = legacyAnswersToPicks({ "contact:c5": { "@include": "yes", fee: "1" } }, PARTIES);
    expect(result).toEqual({ picks: ["contact:c5"], answers: { "contact:c5": { fee: "1" } } });
  });
});
