import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { compareNumbers } from "./compare-numbers";
import type { EntryNumber } from "./person-entry";

const number = (hash: string, last4: string | null, isJudged = false): EntryNumber => ({ hash, last4, isJudged });

describe("compareNumbers", () => {
  it("says whether two stored numbers are the same, may be one, or are not", () => {
    expect(compareNumbers([number("a", "567D")], [])).toBe("none");
    expect(compareNumbers([number("a", null)], [number("a", null)])).toBe("same");
    for (const [x, y] of [["567D", "567D"], ["67D.", "567D"], ["67.D", "567D"], ["**7D", "567D"], ["****", "567D"]] as const) expect(compareNumbers([number("a", x)], [number("b", y)]), x + y).toBe("alike");
    for (const [x, y] of [["567D", "321F"], [null, null], [null, "567D"], ["67D.", "321F"], ["67D.", "77D."]] as const) expect(compareNumbers([number("a", x)], [number("b", y)]), String(x) + y).toBe("other");
  });

  it("goes by the numbers that count where both have one, whatever else they share", () => {
    expect(compareNumbers([number("a", "567D", true), number("-", null)], [number("b", "321F", true), number("-", null)])).toBe("other");
  });

  it("whatever is stored: the same both ways, and never the same without one hash in both", () => {
    const some = fc.array(fc.record({ hash: fc.constantFrom("a", "b", "c", "d"), last4: fc.constantFrom(null, "567D", "67D.", "**7D", "321F"), isJudged: fc.boolean() }), { maxLength: 3 });
    fc.assert(
      fc.property(some, some, (one, other) => {
        const said = compareNumbers(one, other);
        expect(compareNumbers(other, one)).toBe(said);
        expect(said === "none").toBe(one.length === 0 || other.length === 0);
        if (said === "same") expect(one.some(({ hash }) => other.some((each) => each.hash === hash))).toBe(true);
      }),
    );
  });
});
