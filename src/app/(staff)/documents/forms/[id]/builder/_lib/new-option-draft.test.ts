import { describe, expect, it } from "vitest";
import { newOptionDraft } from "./new-option-draft";

describe("newOptionDraft", () => {
  it("has a unique rowId", () => {
    expect(newOptionDraft().rowId).not.toBe(newOptionDraft().rowId);
  });

  it("starts with no flags", () => {
    expect(newOptionDraft("Made up")).toMatchObject({
      label: "Made up",
      origin: null,
      defaultSelected: false,
      requiredSelected: false,
      allowTextInput: false,
      children: [],
    });
  });
});
