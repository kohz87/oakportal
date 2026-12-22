import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { AUTO_APPLY_KEYS } from "./auto-apply-keys";
import { assertAutoApplyAllowed } from "./assert-auto-apply-allowed";

// Property tests over random keys and values (DESIGN 3.8). The gate passes only for the allowlist, in fill-blank mode, for an item this run
// made or linked, and only when the value on the record is known to be blank.

const FAMILY_KEYS = [
  "contact.idNumber",
  "contact.identificationType",
  "contact.contactType",
  "newContact.fullName",
  "newCompany.name",
  "vault.request.items",
  "vault.request.recipients",
  "envelope.send",
  "service.add",
  "company.status",
  "company.name",
  "company.uen",
];
const NEAR_MISS = [...AUTO_APPLY_KEYS, ...FAMILY_KEYS];

const keyArb = fc.oneof(
  fc.constantFrom(...NEAR_MISS),
  fc.constantFrom(...NEAR_MISS).map((key) => key.toUpperCase()),
  fc.constantFrom(...NEAR_MISS).map((key) => key + " "),
  fc.constantFrom(...NEAR_MISS).map((key) => " " + key),
  fc.constantFrom(...NEAR_MISS).map((key) => key + "x"),
  fc.constantFrom(...NEAR_MISS).map((key) => key.replace(".", "_")),
  fc.string({ maxLength: 60 }),
);
const blankArb = fc.constantFrom<unknown>(null, "", "   ", "\t\n");
const valueArb = fc.oneof(
  blankArb,
  fc.constant(undefined),
  fc.string({ minLength: 1, maxLength: 40 }).filter((text) => text.trim() !== ""),
  fc.integer(),
  fc.boolean(),
);

// True when the gate lets the write through (it does not throw).
function passes(check: Parameters<typeof assertAutoApplyAllowed>[0]): boolean {
  try {
    assertAutoApplyAllowed(check);
    return true;
  } catch {
    return false;
  }
}

describe("assertAutoApplyAllowed", () => {
  it("passes only for an allowlisted key, a blank value, fill-blank mode and an item this run made or linked", () => {
    fc.assert(
      fc.property(keyArb, valueArb, fc.constantFrom("off", "fill_blank" as const), fc.boolean(), (fieldKey, currentValue, mode, madeOrLinkedByRun) => {
        const expected =
          AUTO_APPLY_KEYS.includes(fieldKey) &&
          mode === "fill_blank" &&
          madeOrLinkedByRun &&
          (currentValue === null || (typeof currentValue === "string" && currentValue.trim() === ""));
        expect(passes({ fieldKey, currentValue, mode, madeOrLinkedByRun })).toBe(expected);
      }),
      { numRuns: 3000 },
    );
  });

  it("never passes a forbidden family, whatever the rest of the check says", () => {
    fc.assert(
      fc.property(fc.constantFrom(...FAMILY_KEYS), fc.string({ maxLength: 20 }), (family, suffix) => {
        for (const fieldKey of [family, family + "." + suffix, family + suffix]) {
          expect(passes({ fieldKey, currentValue: null, mode: "fill_blank", madeOrLinkedByRun: true })).toBe(false);
        }
      }),
      { numRuns: 500 },
    );
  });

  it("never passes a non-blank current value in fill-blank mode, for any allowlisted key", () => {
    for (const fieldKey of AUTO_APPLY_KEYS) {
      fc.assert(
        fc.property(fc.string({ minLength: 1, maxLength: 30 }).filter((text) => text.trim() !== ""), (currentValue) => {
          expect(passes({ fieldKey, currentValue, mode: "fill_blank", madeOrLinkedByRun: true })).toBe(false);
        }),
        { numRuns: 100 },
      );
    }
  });

  it("refuses an unknown value (undefined) even for an allowlisted key", () => {
    for (const fieldKey of AUTO_APPLY_KEYS) {
      expect(passes({ fieldKey, currentValue: undefined, mode: "fill_blank", madeOrLinkedByRun: true })).toBe(false);
    }
  });

  it("refuses every allowlisted key when the mode is off or the item was made by someone else", () => {
    for (const fieldKey of AUTO_APPLY_KEYS) {
      expect(passes({ fieldKey, currentValue: null, mode: "off", madeOrLinkedByRun: true })).toBe(false);
      expect(passes({ fieldKey, currentValue: null, mode: "fill_blank", madeOrLinkedByRun: false })).toBe(false);
      expect(passes({ fieldKey, currentValue: null, mode: "fill_blank", madeOrLinkedByRun: true })).toBe(true);
    }
  });
});
