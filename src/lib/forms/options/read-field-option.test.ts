// Every stored option shape the import or the builder writes, read to the same choices. The cases of the old
// readStoredChoices test are kept; the rest pin the keys this reader now reads (LIVE-KEYS "Option object keys") and the
// Oakportal departures from Oakcloud.
import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("readFieldOptions", () => {
  it("reads a bare list of label and value objects", () => {
    expect(readFieldOptions([{ label: "Main board", value: "MB" }])).toMatchObject([
      { value: "MB", label: "Main board", defaultSelected: false, requiredSelected: false, bodyHtml: null },
    ]);
  });

  it("reads a single choice with a default selected", () => {
    expect(readFieldOptions([{ defaultSelected: true, label: "Catalist", value: "CT" }])).toMatchObject([
      { value: "CT", label: "Catalist", defaultSelected: true, requiredSelected: false },
    ]);
  });

  it("reads a multiple choice with a required selected option", () => {
    expect(
      readFieldOptions([{ defaultSelected: true, label: "Adopt the statements", requiredSelected: true, value: "adopt" }]),
    ).toMatchObject([{ value: "adopt", label: "Adopt the statements", defaultSelected: true, requiredSelected: true }]);
  });

  it("reads a FAQ answer as bodyHtml", () => {
    expect(readFieldOptions([{ bodyHtml: "<p>Within six months.</p>", label: "When is the meeting?", value: "q1" }])).toMatchObject([
      { value: "q1", label: "When is the meeting?", bodyHtml: "<p>Within six months.</p>" },
    ]);
  });

  it("reads an empty list as no choices", () => {
    expect(readFieldOptions([])).toEqual([]);
  });

  it("reads bare strings as both value and label", () => {
    expect(readFieldOptions(["Ordinary", "Preference shares"])).toMatchObject([
      { value: "Ordinary", label: "Ordinary", stored: "Ordinary" },
      { value: "Preference shares", label: "Preference shares", stored: "Preference shares" },
    ]);
  });

  it("reads a mixed list of strings and objects in order", () => {
    expect(readFieldOptions(["Ordinary", { label: "Preference shares", value: "Preference" }])).toMatchObject([
      { value: "Ordinary", label: "Ordinary" },
      { value: "Preference", label: "Preference shares" },
    ]);
  });

  it("reads Oakportal's own object holding a choices list", () => {
    expect(readFieldOptions({ choices: ["A", "B"], mapTo: null, presetId: null })).toMatchObject([
      { value: "A", label: "A" },
      { value: "B", label: "B" },
    ]);
  });

  it("reads null and plain text as no choices", () => {
    expect(readFieldOptions(null)).toEqual([]);
    expect(readFieldOptions("x")).toEqual([]);
  });

  it("keeps a value with spaces at its ends exactly as stored, and trims the label", () => {
    expect(readFieldOptions([{ label: " Main board ", value: " MB " }])).toMatchObject([
      { value: " MB ", label: "Main board" },
    ]);
  });

  it("falls back to the label when the value is missing", () => {
    expect(readFieldOptions([{ label: "Catalist" }])).toMatchObject([{ value: "Catalist", label: "Catalist" }]);
  });

  it("skips an entry with neither a label nor a value", () => {
    expect(readFieldOptions([{}, { label: "Catalist", value: "CT" }])).toHaveLength(1);
  });

  it("keeps the stored entry itself, so it can be written back unchanged", () => {
    const entry = { label: "Catalist", value: "CT", defaultSelected: true };
    expect(readFieldOptions([entry])[0].stored).toBe(entry);
  });

  it("gives the choices as values for an imported array", () => {
    const values = readFieldOptions([
      { label: "Main board", value: "MB" },
      { label: "Catalist", value: "CT" },
    ]).map((entry) => entry.value);
    expect(values).toEqual(["MB", "CT"]);
  });

  it.each([
    ["bodyHtml", "bodyHtml", "<p>Yes</p>", "<p>Yes</p>", 5, null],
    ["textInputLabel", "textInputLabel", "Please specify", "Please specify", 5, null],
    ["allowTextInput", "allowTextInput", true, true, "yes", false],
    ["defaultSelected", "defaultSelected", true, true, 1, false],
    ["requiredSelected", "requiredSelected", true, true, "true", false],
    ["tooltipText", "tooltipText", "Shown on hover", "Shown on hover", {}, null],
    ["childSelectionMode", "childSelectionMode", "single", "single", "other", "multiple"],
  ] as [string, keyof FieldChoice, unknown, unknown, unknown, unknown][])(
    "%s: a valid value is read, a wrong type gives the default",
    (key, prop, valid, expected, wrong, fallback) => {
      expect(readFieldOptions([{ label: "Main board", value: "MB", [key]: valid }])[0][prop]).toEqual(expected);
      expect(readFieldOptions([{ label: "Main board", value: "MB", [key]: wrong }])[0][prop]).toEqual(fallback);
    },
  );

  it.each([
    ["bodyHtml", null],
    ["textInputLabel", null],
    ["allowTextInput", false],
    ["defaultSelected", false],
    ["requiredSelected", false],
    ["tooltipText", null],
    ["condition", null],
    ["childSelectionMode", "multiple"],
    ["childOptions", []],
  ] as [keyof FieldChoice, unknown][])("%s: absent gives its default", (prop, fallback) => {
    const [choice] = readFieldOptions([{ label: "Main board", value: "MB" }]);
    expect(choice[prop]).toEqual(fallback);
  });

  it("reads a condition object as stored", () => {
    const condition = { fieldKey: "entity_type", operator: "equals", value: "Company" };
    expect(readFieldOptions([{ label: "Main board", value: "MB", condition }])[0].condition).toBe(condition);
  });

  it.each(["x", [], 5, true, null])("condition %j gives null", (condition) => {
    expect(readFieldOptions([{ label: "Main board", value: "MB", condition }])[0].condition).toBeNull();
  });

  it.each(["bodyHtml", "textInputLabel", "textInputPlaceholder", "tooltipText"])(
    "%s: blank text gives null, not an empty string",
    (key) => {
      expect(readFieldOptions([{ label: "Main board", value: "MB", [key]: "   " }])[0][key as keyof FieldChoice]).toBeNull();
    },
  );

  it("reads a text key without cutting it", () => {
    const long = "x".repeat(5000);
    expect(readFieldOptions([{ label: "Main board", value: "MB", bodyHtml: long }])[0].bodyHtml).toBe(long);
  });

  it.each(["x", 5, {}, null])("childOptions %j gives an empty list", (childOptions) => {
    expect(readFieldOptions([{ label: "Main board", value: "MB", childOptions }])[0].childOptions).toEqual([]);
  });

  it("reads textInputPlaceholder as stored text", () => {
    expect(readFieldOptions([{ label: "Other", value: "O", textInputPlaceholder: " Name " }])[0].textInputPlaceholder).toBe(
      "Name",
    );
  });

  it("keeps a value that is a number as its string", () => {
    expect(readFieldOptions([{ label: "Seven", value: 7 }])[0]).toMatchObject({ value: "7", label: "Seven" });
  });

  it("gives a label of the value when an object has only a value", () => {
    expect(readFieldOptions([{ value: "MB" }])[0]).toMatchObject({ value: "MB", label: "MB" });
  });

  it("uses a label as the value when an object has only a label", () => {
    expect(readFieldOptions([{ label: "Catalist" }])[0]).toMatchObject({ value: "Catalist", label: "Catalist" });
  });

  it("uses the label as the value when the value is blank", () => {
    expect(readFieldOptions([{ label: "Catalist", value: "   " }])[0]).toMatchObject({ value: "Catalist", label: "Catalist" });
  });

  it("drops an object whose value and label are both blank", () => {
    expect(readFieldOptions([{ label: " ", value: "  " }])).toEqual([]);
  });

  it("drops a blank string entry", () => {
    expect(readFieldOptions(["  ", "A"])).toMatchObject([{ value: "A" }]);
  });

  it("reads a child with its own childOptions, but its grandchildren are empty", () => {
    const [parent] = readFieldOptions([
      {
        label: "Parent",
        value: "P",
        childOptions: [{ label: "Child", value: "C", childOptions: [{ label: "Grandchild", value: "G" }] }],
      },
    ]);
    expect(parent.childOptions).toHaveLength(1);
    expect(parent.childOptions[0]).toMatchObject({ value: "C", label: "Child" });
    expect(parent.childOptions[0].childOptions).toEqual([]);
  });

  it("reads a child that is a plain string", () => {
    const [parent] = readFieldOptions([{ label: "Parent", value: "P", childOptions: ["Alpha"] }]);
    expect(parent.childOptions).toMatchObject([{ value: "Alpha", label: "Alpha" }]);
  });

  it("drops a bad child and keeps its siblings", () => {
    const [parent] = readFieldOptions([
      { label: "Parent", value: "P", childOptions: [null, { label: "Beta", value: "B" }, 3, {}] },
    ]);
    expect(parent.childOptions.map((child) => child.value)).toEqual(["B"]);
  });

  it("reads childSelectionMode single only when stored single", () => {
    expect(readFieldOptions([{ label: "A", value: "A", childSelectionMode: "single" }])[0].childSelectionMode).toBe("single");
    expect(readFieldOptions([{ label: "A", value: "A", childSelectionMode: "other" }])[0].childSelectionMode).toBe("multiple");
  });

  it("reads an object list that is nested under choices", () => {
    expect(readFieldOptions({ choices: [{ label: "Main board", value: "MB" }] })).toMatchObject([{ value: "MB" }]);
  });

  it("reads {} as no choices", () => {
    expect(readFieldOptions({})).toEqual([]);
  });

  it("reads a mixed list, keeping only the readable entries", () => {
    expect(readFieldOptions([null, 3, [], "A"]).map((entry) => entry.value)).toEqual(["A"]);
  });

  it("does not change the input, and returns new objects", () => {
    const input = deepFreeze([{ label: " Main board ", value: " MB ", childOptions: [{ label: "C", value: "C" }] }]);
    const snapshot = JSON.stringify(input);
    const out = readFieldOptions(input);
    expect(out).not.toBe(input);
    expect(out[0].childOptions).not.toBe(input[0].childOptions);
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it.each([null, undefined, "text", 42, [], { choices: "x" }, { choices: [null, 3, { label: {} }] }])(
    "never throws and gives no choices for %j",
    (raw) => {
      expect(readFieldOptions(deepFreeze(raw))).toEqual([]);
    },
  );
});
