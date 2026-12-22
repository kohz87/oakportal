import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { uenKey } from "./uen-key";

const uen = fc.stringMatching(/^[0-9A-Z]{8,10}$/);
const gaps = fc.array(fc.constantFrom("", " ", "  ", "\t"), { minLength: 11, maxLength: 11 });

describe("uenKey", () => {
  it("reads one UEN the same whatever its capitals and spaces", () => {
    fc.assert(
      fc.property(uen, gaps, fc.boolean(), (value, spaces, lower) => {
        const typed = [...(lower ? value.toLowerCase() : value)].map((char, i) => spaces[i] + char).join("") + spaces[10];
        expect(uenKey(typed)).toBe(value);
      }),
    );
  });
});
