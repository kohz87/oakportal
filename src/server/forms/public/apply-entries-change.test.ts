import { describe, expect, it } from "vitest";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { applyEntriesChange } from "./apply-entries-change";
import type { PublicFormField } from "./public-form-view";

// A section "dirs" (min 1, max given) with a name question and a role dropdown.
const field = (over: Partial<Omit<PublicFormField, "validation">> & { validation?: unknown }): PublicFormField => ({
  id: "id-" + (over.key ?? "x"),
  key: "x",
  type: "SHORT_TEXT",
  label: null,
  helpText: null,
  placeholder: null,
  isRequired: false,
  hideLabel: false,
  isReadOnly: false,
  isIdNumber: false,
  condition: null,
  options: [],
  ...over,
}) as PublicFormField;

const sectionOf = (max: number | null) => {
  const fields: PublicFormField[] = [
    field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatMinItems: 1, repeatMaxItems: max } }),
    field({ key: "name", label: "Name" }),
    field({ key: "role", type: "DROPDOWN" }),
    field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
  ];
  return readRepeatSections(fields);
};

describe("applyEntriesChange", () => {
  it("adds an entry to one entry and reports its index", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: ["Ann"], role: ["Director"] }, sections, { kind: "add", startKey: "dirs" });
    expect(result.applied).toBe(true);
    expect(result.newIndex).toBe(1);
    expect(result.answers).toEqual({ name: ["Ann", ""], role: ["Director", ""] });
  });

  it("does nothing at the most entries", () => {
    const sections = sectionOf(2);
    const before = { name: ["Ann", "Bo"] };
    const result = applyEntriesChange(before, sections, { kind: "add", startKey: "dirs" });
    expect(result.applied).toBe(false);
    expect(result.answers).toEqual(before);
  });

  it("removes the middle of three and keeps the order", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: ["Ann", "Bo", "Cy"] }, sections, { kind: "remove", startKey: "dirs", index: 1 });
    expect(result.applied).toBe(true);
    expect(result.answers.name).toEqual(["Ann", "Cy"]);
  });

  it("does nothing at the fewest entries", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: ["Ann"] }, sections, { kind: "remove", startKey: "dirs", index: 0 });
    expect(result.applied).toBe(false);
    expect(result.answers).toEqual({ name: ["Ann"] });
  });

  it("does nothing for an index out of range", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: ["Ann", "Bo"] }, sections, { kind: "remove", startKey: "dirs", index: 5 });
    expect(result.applied).toBe(false);
  });

  it("does nothing for a key that is not a section", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: ["Ann", "Bo"] }, sections, { kind: "add", startKey: "nope" });
    expect(result.applied).toBe(false);
    expect(result.section).toBeNull();
  });

  it("gives the same result when the same add is applied twice from the same input", () => {
    const sections = sectionOf(null);
    const input = { name: ["Ann"] };
    const first = applyEntriesChange(input, sections, { kind: "add", startKey: "dirs" });
    const second = applyEntriesChange(input, sections, { kind: "add", startKey: "dirs" });
    expect(second.answers).toEqual(first.answers);
    expect(input).toEqual({ name: ["Ann"] });
  });

  it("reads a legacy scalar answer as entry 1", () => {
    const sections = sectionOf(null);
    const result = applyEntriesChange({ name: "Ann" }, sections, { kind: "add", startKey: "dirs" });
    expect(result.answers.name).toEqual(["Ann", ""]);
  });
});

describe("applyEntriesChange: choices and read-only questions", () => {
  const withDefaults = () => {
    const fields: PublicFormField[] = [
      field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatMinItems: 1, repeatMaxItems: null } }),
      field({ key: "name", label: "Name" }),
      field({ key: "role", type: "SINGLE_CHOICE", options: [{ value: "Director", label: "Director", defaultSelected: true }, { value: "Other", label: "Other" }] as never }),
      field({ key: "prefilled", isReadOnly: true }),
      field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
      field({ key: "signer", type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "name" } }),
    ];
    return { fields, sections: readRepeatSections(fields) };
  };

  it("gives a new entry the preselected choice", () => {
    const { fields, sections } = withDefaults();
    const result = applyEntriesChange({ name: ["Ann"], role: ["Other"] }, sections, { kind: "add", startKey: "dirs" }, fields);
    expect(result.answers.role).toEqual(["Other", "Director"]);
    expect(result.answers.name).toEqual(["Ann", ""]);
  });

  it("leaves a prefilled read-only question as it is on add and on remove", () => {
    const { fields, sections } = withDefaults();
    const added = applyEntriesChange({ name: ["Ann"], prefilled: ["kept"] }, sections, { kind: "add", startKey: "dirs" }, fields);
    expect(added.answers.prefilled).toEqual(["kept"]);
    const removed = applyEntriesChange({ name: ["Ann", "Bo"], prefilled: ["kept"] }, sections, { kind: "remove", startKey: "dirs", index: 1 }, fields);
    expect(removed.answers.prefilled).toEqual(["kept"]);
  });

  it("moves a later person up in a dropdown fed by the section when an entry is removed, and clears the removed person's choice", () => {
    const { fields, sections } = withDefaults();
    const base = { name: ["Ann", "Bo", "Cy"] };
    const later = applyEntriesChange({ ...base, signer: "new-person:2" }, sections, { kind: "remove", startKey: "dirs", index: 0 }, fields);
    expect(later.answers.signer).toBe("new-person:1");
    const same = applyEntriesChange({ ...base, signer: "new-person:1" }, sections, { kind: "remove", startKey: "dirs", index: 1 }, fields);
    expect(same.answers.signer).toBe("");
  });

  it("starts a new entry with the questions' defaults, a typed one too", () => {
    const fields: PublicFormField[] = [
      field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatMinItems: 1 } }),
      field({ key: "country", validation: { defaultValue: "Singapore" } }),
      field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    const result = applyEntriesChange({ country: ["Malaysia"] }, readRepeatSections(fields), { kind: "add", startKey: "dirs" });
    expect(result.answers).toEqual({ country: ["Malaysia", "Singapore"] });
  });
});
