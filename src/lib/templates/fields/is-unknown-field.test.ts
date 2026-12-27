import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { HIDDEN_CONTACT_KEY } from "@/lib/templates/hidden-contact-key";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { isUnknownField } from "./is-unknown-field";
import { missingFieldName } from "./missing-field-name";

const FILLED = [...PLACEHOLDER_CATALOGUE, ...REPEAT_BLOCKS.flatMap(({ fields }) => fields), ...Object.values(PERSON_FIELDS).flat()].map(({ key }) => key);

describe("a field nobody knows", () => {
  it("is none that the records fill in, that is asked, or that somebody named", () => {
    for (const key of FILLED) expect(isUnknownField(key)).toBe(false);
    fc.assert(
      fc.property(fc.constantFrom("custom.", "item.", "meeting.", "resolution.", "agreement.", ""), fc.stringMatching(/^[a-z][a-zA-Z0-9_]{0,12}$/), (head, name) => {
        expect(isUnknownField(head + name)).toBe(false);
        expect(isUnknownField("zz." + name + "Zz")).toBe(true);
        expect(isUnknownField("zz." + name + "Zz", "ZZ what somebody called it")).toBe(false);
      }),
    );
    // Somebody who is picked, whatever they are called.
    expect(isUnknownField("nominee.address")).toBe(false);
    // Spelled wrongly, no record can fill it in.
    expect(["company.nmae", "director.roel", "zz.unknown"].map((key) => isUnknownField(key))).toEqual([true, true, true]);
  });

  // Regression: a message said "director.role" and "zz.unknown".
  it("is named as it was typed, and every other field in words", () => {
    expect(missingFieldName("director.role", {})).toBe("Director role");
    expect(missingFieldName("custom.bank", { "custom.bank": "Bank to open with" })).toBe("Bank to open with");
    expect(missingFieldName("zz.unknown", { "zz.unknown": "Zz unknown" })).toBe("“zz.unknown” (not a known field)");
    expect(missingFieldName(HIDDEN_CONTACT_KEY, {})).toBe("a contact detail");
    for (const key of FILLED) expect(missingFieldName(key, {})).not.toMatch(/[a-z]\.[a-z]|\{/i);
  });
});
