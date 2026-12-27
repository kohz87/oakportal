import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isSameName } from "./is-same-name";

describe("isSameName", () => {
  it("leaves aside capitals, spaces, punctuation, accents and the order of the words", () => {
    for (const other of ["TAN, Mei Ling", "tan  mei-ling", "Mei Ling Tan.", "Tan Meiling", "Tan Méi Ling"]) expect(isSameName("Tan Mei Ling", other), other).toBe(true);
    for (const other of ["Tan Mei", "Tan Mei Lin", "Tan Li Mei Ng", ""]) expect(isSameName("Tan Mei Ling", other), other).toBe(false);
    expect(isSameName("-", ".")).toBe(false);
    expect(isSameName("陈美玲", "陈美玲")).toBe(true);
  });

  it("any words, in any order, with any marks between them", () => {
    fc.assert(
      fc.property(fc.array(fc.stringMatching(/^[a-z]{1,8}$/), { minLength: 1, maxLength: 4 }), fc.constantFrom(" ", "  ", ", ", "-", " / "), fc.boolean(), (words, mark, upper) => {
        const other = [...words].reverse().join(mark);
        expect(isSameName(words.join(" "), upper ? other.toUpperCase() : other)).toBe(true);
      }),
    );
  });
});
