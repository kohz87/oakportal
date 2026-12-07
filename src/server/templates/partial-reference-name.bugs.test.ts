import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { partialReferenceName, PARTIAL_NAME_MAX } from "./partial-reference-name";

// Bugs: a long typed name made a reference name over the 100 limit once a collision suffix was added (248711c8); a name with no
// Latin letters made an empty or colliding reference (c91efdb3).
describe("partialReferenceName", () => {
  it("always gives a lower-case dashed name that starts with a letter, has no trailing dash and leaves room for a suffix", () => {
    fc.assert(
      fc.property(fc.string({ unit: "binary", maxLength: 200 }), (typed) => {
        const name = partialReferenceName(typed, () => "abc123");
        expect(name).toMatch(/^[a-z][a-z0-9-]*$/);
        expect(name.endsWith("-")).toBe(false);
        expect(name.length + "-999".length).toBeLessThanOrEqual(PARTIAL_NAME_MAX);
      }),
      { numRuns: 300 },
    );
  });

  it("cuts a long typed name so a collision suffix still fits under the limit", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z ]{93,200}$/), (typed) => {
        const name = partialReferenceName(typed, () => "abc123");
        expect(name.length).toBeLessThanOrEqual(PARTIAL_NAME_MAX - 8);
        expect(name + "-999").toHaveLength(Math.min(name.length + 4, PARTIAL_NAME_MAX));
      }),
    );
  });

  it("gives two different random codes two different names for text with no Latin letters or digits", () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom("\u{9ad8}", "\u{7ea7}", "\u{0b95}", "!", " ", "-"), minLength: 1, maxLength: 12 }), (typed) => {
        expect(partialReferenceName(typed, () => "aaaaaa")).toBe("partial-aaaaaa");
        expect(partialReferenceName(typed, () => "bbbbbb")).not.toBe(partialReferenceName(typed, () => "aaaaaa"));
      }),
    );
  });

  it("is stable: a name made from an already made name does not change", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Za-z0-9 ]{1,150}$/), (typed) => {
        const once = partialReferenceName(typed, () => "abc123");
        expect(partialReferenceName(once, () => "abc123")).toBe(once);
      }),
    );
  });
});
