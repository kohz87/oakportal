import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { escapeLike } from "./escape-like";

// Bug (c91efdb3, 248711c8): a typed "%" or "_" in a search box acted as a SQL wildcard and matched everything.
// A small LIKE matcher (% any run, _ any one character, backslash escapes the next character) is the oracle.
function likeMatches(pattern: string, text: string): boolean {
  const re = new RegExp(
    "^" +
      pattern.replace(/\\(.)|(%)|(_)|([\s\S])/gs, (_m, escaped, any, one, plain) => {
        if (escaped !== undefined) return escaped.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (any) return ".*";
        if (one) return ".";
        return plain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }) +
      "$",
    "s",
  );
  return re.test(text);
}

const typed = fc.string({ unit: fc.constantFrom("a", "b", "%", "_", "\\", " ", "1"), maxLength: 10 });

describe("escapeLike", () => {
  it("makes a LIKE pattern that matches exactly the typed text and nothing else", () => {
    fc.assert(
      fc.property(typed, typed, (search, other) => {
        const pattern = escapeLike(search);
        expect(likeMatches(pattern, search)).toBe(true);
        expect(likeMatches(pattern, other)).toBe(search === other);
        expect(likeMatches("%" + pattern + "%", "xx" + search + "yy")).toBe(true);
      }),
      { numRuns: 300 },
    );
  });
});
