// Every stored option shape the import or the builder writes, read to the same choices.
import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/server/forms/field-options";
import { readPresetOptions } from "@/server/forms/read-preset-options";
import { readStoredChoices } from "@/server/forms/read-stored-choices";

describe("readStoredChoices", () => {
  it("reads a bare list of label and value objects", () => {
    expect(readStoredChoices([{ label: "Main board", value: "MB" }])).toMatchObject([
      { value: "MB", label: "Main board", defaultSelected: false, requiredSelected: false, bodyHtml: null },
    ]);
  });

  it("reads a single choice with a default selected", () => {
    expect(readStoredChoices([{ defaultSelected: true, label: "Catalist", value: "CT" }])).toMatchObject([
      { value: "CT", label: "Catalist", defaultSelected: true, requiredSelected: false },
    ]);
  });

  it("reads a multiple choice with a required selected option", () => {
    expect(
      readStoredChoices([{ defaultSelected: true, label: "Adopt the statements", requiredSelected: true, value: "adopt" }]),
    ).toMatchObject([{ value: "adopt", label: "Adopt the statements", defaultSelected: true, requiredSelected: true }]);
  });

  it("reads a FAQ answer as bodyHtml", () => {
    expect(readStoredChoices([{ bodyHtml: "<p>Within six months.</p>", label: "When is the meeting?", value: "q1" }])).toMatchObject([
      { value: "q1", label: "When is the meeting?", bodyHtml: "<p>Within six months.</p>" },
    ]);
  });

  it("reads an empty list as no choices", () => {
    expect(readStoredChoices([])).toEqual([]);
  });

  it("reads bare strings as both value and label", () => {
    expect(readStoredChoices(["Ordinary", "Preference shares"])).toMatchObject([
      { value: "Ordinary", label: "Ordinary", stored: "Ordinary" },
      { value: "Preference shares", label: "Preference shares", stored: "Preference shares" },
    ]);
  });

  it("reads a mixed list of strings and objects in order", () => {
    expect(readStoredChoices(["Ordinary", { label: "Preference shares", value: "Preference" }])).toMatchObject([
      { value: "Ordinary", label: "Ordinary" },
      { value: "Preference", label: "Preference shares" },
    ]);
  });

  it("reads Oakportal's own object holding a choices list", () => {
    expect(readStoredChoices({ choices: ["A", "B"], mapTo: null, presetId: null })).toMatchObject([
      { value: "A", label: "A" },
      { value: "B", label: "B" },
    ]);
  });

  it("reads null and plain text as no choices", () => {
    expect(readStoredChoices(null)).toEqual([]);
    expect(readStoredChoices("x")).toEqual([]);
  });

  it("keeps a value with spaces at its ends exactly as stored", () => {
    expect(readStoredChoices([{ label: "Main board", value: " MB " }])[0].value).toBe(" MB ");
  });

  it("falls back to the label when the value is missing", () => {
    expect(readStoredChoices([{ label: "Catalist" }])).toMatchObject([{ value: "Catalist", label: "Catalist" }]);
  });

  it("skips an entry with neither a label nor a value", () => {
    expect(readStoredChoices([{}, { label: "Catalist", value: "CT" }])).toHaveLength(1);
  });

  it("keeps the stored entry itself, so it can be written back unchanged", () => {
    const entry = { label: "Catalist", value: "CT", defaultSelected: true };
    expect(readStoredChoices([entry])[0].stored).toBe(entry);
  });

  it("gives the choices as values for an imported array", () => {
    const options = readFieldOptions([
      { label: "Main board", value: "MB" },
      { label: "Catalist", value: "CT" },
    ]);
    expect(options.choices).toEqual(["MB", "CT"]);
    expect(options.mapTo).toBeNull();
  });
});

describe("readPresetOptions", () => {
  it("keeps the entries of an imported preset list, which are objects rather than texts", () => {
    const imported = [{ label: "Singaporean", value: "SG" }, { label: "Malaysian", value: "MY" }];
    expect(readPresetOptions(imported)).toEqual(imported);
    expect(readPresetOptions(["A", " ", "B"])).toEqual(["A", "B"]);
  });
});
