import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { keepFieldSettings } from "./keep-field-settings";
import { readFieldSpecs } from "./read-field-specs";
import { storeFieldChoices } from "./store-field-choices";

describe("keepFieldSettings", () => {
  it("a choice keeps every value and the label people read, however often the template is saved", () => {
    const word = fc.stringMatching(/^[A-Za-z0-9]{1,8}$/);
    fc.assert(fc.property(fc.uniqueArray(fc.record({ value: word, label: word }), { selector: (one) => one.value, minLength: 1, maxLength: 5 }), (choices) => {
      const rebuilt = [{ type: "field", key: "holder" }];
      let stored: unknown[] = [{ key: "holder", valueType: "choice", options: storeFieldChoices(choices) }];
      for (let save = 0; save < 3; save += 1) stored = keepFieldSettings(rebuilt, stored);
      expect(readFieldSpecs(stored, ["holder"])[0]).toMatchObject({ type: "choice", choices });
    }));
  });

  it("keeps what a list from a Word file asks about each person, which the text says only by key", () => {
    const person = { fieldKind: "personField", key: "item.zz_part", repeaterTag: "repeat.directors", type: "currency", label: "ZZ part" };
    expect(keepFieldSettings([{ key: "a" }], keepFieldSettings([{ key: "a" }], [{ key: "a" }, person]))).toEqual([{ key: "a" }, person]);
    // One that was made in the text goes with it.
    expect(keepFieldSettings([{ key: "a" }], [{ key: "a" }, { ...person, own: true }])).toEqual([{ key: "a" }]);
  });

  it("stores a choice that reads as its value as plain text", () => {
    expect(keepFieldSettings([{ key: "a" }], [{ key: "a", valueType: "choice", options: ["Hall", { value: "r", label: "Room" }] }])).toEqual([{ key: "a", valueType: "choice", options: ["Hall", { value: "r", label: "Room" }] }]);
  });
});
