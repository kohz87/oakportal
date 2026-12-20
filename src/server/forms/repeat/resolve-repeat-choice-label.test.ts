import { describe, expect, it } from "vitest";
import { resolveRepeatChoiceLabel } from "./resolve-repeat-choice-label";

const validation = {
  optionsFromRepeatFieldKey: "person_name",
  optionsFromRepeatFieldIdKey: "person_id",
};

describe("resolveRepeatChoiceLabel", () => {
  it("resolves a matching ID or new-person index with blank ID", () => {
    const answers = { person_name: [" Ann ", "Bo", "  "], person_id: ["p-1", "", ""] };
    expect(resolveRepeatChoiceLabel(validation, "p-1", answers)).toBe("Ann");
    expect(resolveRepeatChoiceLabel(validation, "new-person:1", answers)).toBe("Bo");
  });

  it("returns null for unknown IDs, blank names, or missing keys", () => {
    const answers = { person_name: ["Ann", "  "], person_id: ["p-1", ""] };
    expect(resolveRepeatChoiceLabel(validation, "unknown", answers)).toBeNull();
    expect(resolveRepeatChoiceLabel(validation, "new-person:1", answers)).toBeNull();
    expect(resolveRepeatChoiceLabel({ optionsFromRepeatFieldKey: "person_name" }, "p-1", answers)).toBeNull();
    expect(resolveRepeatChoiceLabel(validation, "", answers)).toBeNull();
  });

  it("finds a new person by place when the ID question was never posted back", () => {
    const answers = { person_name: ["Ann", "Bo"] };
    expect(resolveRepeatChoiceLabel(validation, "new-person:1", answers)).toBe("Bo");
    expect(resolveRepeatChoiceLabel({ optionsFromRepeatFieldKey: "person_name" }, "new-person:0", answers)).toBe("Ann");
    expect(resolveRepeatChoiceLabel(validation, "new-person:0", { ...answers, person_id: [null, "p-2"] })).toBe("Ann");
    // A person who has an ID is named by place too: an ID-number dropdown stores "new-person:<n>" for everyone.
    expect(resolveRepeatChoiceLabel(validation, "new-person:1", { ...answers, person_id: [null, "p-2"] })).toBe("Bo");
  });
});
