import { describe, expect, it } from "vitest";
import { isListDefinition } from "./is-list-definition";

describe("isListDefinition", () => {
  it("flags repeating-list entries and repeat keys", () => {
    expect(isListDefinition({ key: "repeat.contacts.applicant", fieldKind: "repeaterName" })).toBe(true);
    expect(isListDefinition({ key: "directors", fieldKind: "documentPerPerson" })).toBe(true);
    expect(isListDefinition({ key: "shortlist", fieldKind: "contactShortlist" })).toBe(true);
    expect(isListDefinition("repeat.officers")).toBe(true);
    expect(isListDefinition({ key: "repeat.shareholders" })).toBe(true);
  });

  it("leaves value entries alone", () => {
    expect(isListDefinition({ key: "custom.agm_date" })).toBe(false);
    expect(isListDefinition("custom.agm_date")).toBe(false);
    expect(isListDefinition({ key: "custom.repeated", fieldKind: "personField" })).toBe(false);
    expect(isListDefinition(null)).toBe(false);
    expect(isListDefinition(42)).toBe(false);
  });
});
