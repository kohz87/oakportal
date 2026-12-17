import { describe, expect, it } from "vitest";
import { defaultPicks } from "./default-picks";
import { partyRule } from "./party-rule";
import type { Party } from "./party-types";

const ONE: Party = { key: "officer:o1", name: "ZZ UX TEST Fay", roles: ["Director"], sources: ["officers"], corporate: false };
const TWO: Party = { key: "officer:o2", name: "ZZ UX TEST Gus", roles: ["Secretary"], sources: ["officers"], corporate: false };

describe("defaultPicks", () => {
  it("ticks every director", () => {
    expect(defaultPicks(partyRule("repeat.directors")!, [ONE, TWO])).toEqual(["officer:o1", "officer:o2"]);
  });

  it("ticks nobody in a contacts list", () => {
    expect(defaultPicks(partyRule("repeat.contacts.applicant")!, [ONE, TWO])).toEqual([]);
  });

  it("ticks nobody in an officers list, even with one candidate", () => {
    expect(defaultPicks(partyRule("repeat.officers")!, [ONE])).toEqual([]);
    expect(defaultPicks(partyRule("repeat.officers")!, [ONE, TWO])).toEqual([]);
  });

  it("ticks nobody for a single picker", () => {
    expect(defaultPicks(partyRule("selectedDirector")!, [ONE])).toEqual([]);
  });
});
