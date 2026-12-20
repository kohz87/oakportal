import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { toOptionDrafts } from "./to-option-drafts";

describe("toOptionDrafts", () => {
  it("maps flags and Other box", () => {
    const [draft] = toOptionDrafts(readFieldOptions([{ value: "o", label: "Other", allowTextInput: true, textInputLabel: "Say more", requiredSelected: true }]));
    expect(draft).toMatchObject({ origin: 0, label: "Other", allowTextInput: true, textInputLabel: "Say more", requiredSelected: true });
  });

  it("maps children", () => {
    const [draft] = toOptionDrafts(readFieldOptions([{ value: "p", label: "Parent", childOptions: [{ value: "c", label: "Child" }] }]));
    expect(draft?.children).toEqual([expect.objectContaining({ origin: 0, label: "Child" })]);
  });

  it("a string entry gives a plain draft", () => {
    const [draft] = toOptionDrafts(readFieldOptions(["plain"]));
    expect(draft).toMatchObject({ label: "plain", defaultSelected: false, requiredSelected: false, allowTextInput: false, hasRule: false });
  });

  it("marks an option that has a rule", () => {
    const [draft] = toOptionDrafts(readFieldOptions([{ value: "o", label: "O", condition: { fieldKey: "x", equals: "y" } }]));
    expect(draft?.hasRule).toBe(true);
  });
});
