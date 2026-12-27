import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { areTwoPeople } from "./are-two-people";
import { groupSamePerson, type PersonRecord } from "./group-same-person";

const row = (contactId: string | null, numberKey: string | null = null, contactNumberKey: string | null = null): PersonRecord => ({ name: "ZZ Tan", contactId, numberKey, contactNumberKey });

describe("areTwoPeople", () => {
  it("says two only for other contacts or other ID numbers", () => {
    expect(areTwoPeople([row("c1")], [row("c2")])).toBe(true);
    expect(areTwoPeople([row(null, "n1")], [row("c1", null, "n2")])).toBe(true);
    for (const [a, b] of [[row(null), row(null)], [row("c1"), row(null)], [row(null, "n1"), row(null)], [row(null, "n1"), row("c1")], [row("c1", "n1"), row("c1", "n2")]] as const) expect(areTwoPeople([a], [b])).toBe(false);
  });

  it("whatever is recorded: the same both ways, and never for one person", () => {
    const any = fc.record({ name: fc.constant("ZZ Tan"), contactId: fc.constantFrom(null, "c1", "c2"), numberKey: fc.constantFrom(null, "n1", "n2") });
    fc.assert(
      fc.property(any, any, (a, b) => {
        expect(areTwoPeople([a], [b])).toBe(areTwoPeople([b], [a]));
        if (groupSamePerson([a, b]).length === 1) expect(areTwoPeople([a], [b])).toBe(false);
      }),
    );
  });
});
