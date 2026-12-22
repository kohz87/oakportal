import { describe, expect, it } from "vitest";
import { getRegisterBlockedFirstChars } from "./get-register-blocked-first-chars";
import { getRegisterStartPattern } from "./get-register-start-pattern";

const TYPED = ["Flying Zebra", "Acme", "24 Hours", "Q", "Singapore Star", "The Tea House", "S'pore Tan", "É Lune", "Unique"];
const PREFIXES = ["", "THE ", "the ", "SINGAPORE ", "S'PORE ", "& ", "(", "' ", "É", "1", "a", "Z", "s", "T"];

describe("getRegisterBlockedFirstChars", () => {
  it("blocks other plain letters and digits, in both cases", () => {
    const blocked = getRegisterBlockedFirstChars("Flying Zebra") ?? "";
    expect(blocked).toContain("A");
    expect(blocked).toContain("a");
    expect(blocked).toContain("7");
    for (const char of ["F", "f", "S", "s", "T", "t", "&", "(", "É"]) expect(blocked).not.toContain(char);
  });

  it("never blocks a register name the start pattern accepts, for random names and rows", () => {
    // A seeded generator, so a failure can be repeated. Rows are built near the typed name, else almost none would be accepted.
    let seed = 20261222;
    const next = (max: number) => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      return (seed >> 8) % max;
    };
    const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 &'’().-ÀÉÎÑÖÜàéîñöüÿŸıſßæŒ李"];
    const word = (max: number) => Array.from({ length: 1 + next(max) }, () => letters[next(letters.length)]).join("");
    let accepted = 0;
    for (let round = 0; round < 40000; round += 1) {
      const typed = next(3) === 0 ? TYPED[next(TYPED.length)]! : word(6);
      const start = getRegisterStartPattern(typed);
      const blocked = getRegisterBlockedFirstChars(typed);
      expect(blocked === null).toBe(start === null);
      if (start === null || blocked === null) continue;
      const tail = next(2) === 0 ? typed : typed.toLowerCase();
      const row = (next(2) === 0 ? PREFIXES[next(PREFIXES.length)]! : word(2)) + (next(4) === 0 ? word(6) : tail);
      if (!new RegExp(start).test(row.toUpperCase())) continue;
      accepted += 1;
      expect(blocked.includes([...row][0]!), JSON.stringify({ typed, row })).toBe(false);
    }
    expect(accepted).toBeGreaterThan(5000);
  });

  it("gives null when only ignored words are left", () => {
    expect(getRegisterBlockedFirstChars("The Company Pte Ltd")).toBeNull();
  });
});
