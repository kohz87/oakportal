import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { idNumberKey } from "./id-number-key";

const key = (idNumberLast4: string | null, idNumberPrefix: string | null = "S") => idNumberKey({ idNumberHash: "zz-hash", idNumberPrefix, idNumberLast4 });

describe("idNumberKey", () => {
  it("is the stored hash where the last four characters show a number", () => {
    for (const last4 of ["567D", "4321", "007Z", "12AB"]) expect(key(last4), last4).toBe("zz-hash");
  });

  it("is none for what can't be judged", () => {
    for (const last4 of [null, "", "67D.", "••7D", "**67", "0000", "000Z", "ABC1", "NONE", "67D"]) expect(key(last4), String(last4)).toBeNull();
    // Counterexample found (review, S9): "*****567D" was a number, and another one than "S1234567D".
    for (const prefix of ["*", "•", "."]) expect(key("567D", prefix), prefix).toBeNull();
    for (const stored of [null, undefined, { idNumberHash: null, idNumberPrefix: "S", idNumberLast4: "567D" }]) expect(idNumberKey(stored)).toBeNull();
  });

  it("whatever is stored: the hash itself or nothing, and never for a sign that is no letter or digit", () => {
    fc.assert(
      fc.property(fc.string(), fc.string({ maxLength: 6 }), (idNumberHash, idNumberLast4) => {
        const found = idNumberKey({ idNumberHash, idNumberPrefix: "S", idNumberLast4 });
        expect([idNumberHash, null]).toContain(found);
        if (found !== null) expect(idNumberLast4).toMatch(/^[\p{L}\p{N}]{4}$/u);
      }),
    );
  });
});
