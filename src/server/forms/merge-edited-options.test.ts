import { describe, expect, it } from "vitest";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { mergeEditedOptions } from "./merge-edited-options";
import type { OptionRow } from "./option-row-types";

function row(over: Partial<OptionRow> & { label: string }): OptionRow {
  return {
    origin: null,
    defaultSelected: false,
    requiredSelected: false,
    allowTextInput: false,
    textInputLabel: null,
    tooltipText: null,
    bodyHtml: null,
    childSelectionMode: "multiple",
    children: [],
    ...over,
  };
}

const STORED = [
  "apple",
  { value: "pear", label: "Pear", condition: { fieldKey: "X", equals: "yes" }, placeholder: "kept", extra: 1 },
  { value: "other", label: "Other", allowTextInput: true, textInputLabel: "Tell us" },
  { value: "parent", label: "Parent", childOptions: [{ value: "c1", label: "Child one" }] },
];
const ENTRIES = readFieldOptions(STORED);

// Every stored option as an unchanged editor row (no flags set), each pointing at its stored index.
function rowsFor(): OptionRow[] {
  return ENTRIES.map((entry, index) => row({ origin: index, label: entry.label, children: entry.childOptions.map((child, childIndex) => row({ origin: childIndex, label: child.label })) }));
}

describe("mergeEditedOptions", () => {
  it("rewording keeps the stored value", () => {
    const [out] = mergeEditedOptions([row({ origin: 0, label: "Red apple" })], ENTRIES);
    expect(out).toEqual({ value: "apple", label: "Red apple" });
  });

  it("unknown keys survive", () => {
    const [, out] = mergeEditedOptions([row({ origin: 0, label: "Apple" }), row({ origin: 1, label: "Pear" })], ENTRIES);
    expect(out).toMatchObject({ value: "pear", extra: 1, placeholder: "kept" });
  });

  it("the option rule survives", () => {
    const [, out] = mergeEditedOptions([row({ origin: 0, label: "Apple" }), row({ origin: 1, label: "Pear" })], ENTRIES);
    expect(out).toMatchObject({ condition: { fieldKey: "X", equals: "yes" } });
  });

  it("a new row gets a unique value", () => {
    const [, , , , added] = mergeEditedOptions([...rowsFor(), row({ label: "Banana" })], ENTRIES);
    expect(added).toBe("Banana");
  });

  it("a string entry with no flags stays a string", () => {
    const [out] = mergeEditedOptions([row({ origin: 0, label: "apple" })], ENTRIES);
    expect(out).toBe("apple");
  });

  it("turning on Other writes allowTextInput and the label", () => {
    const [out] = mergeEditedOptions([row({ origin: 0, label: "Apple", allowTextInput: true, textInputLabel: "Say more" })], ENTRIES);
    expect(out).toMatchObject({ value: "apple", allowTextInput: true, textInputLabel: "Say more" });
  });

  it("turning it off removes the keys", () => {
    const [, , out] = mergeEditedOptions(rowsFor(), ENTRIES);
    expect(out).toEqual({ value: "other", label: "Other" });
  });

  it("reordering keeps each value", () => {
    const reversed = [...rowsFor()].reverse();
    const values = mergeEditedOptions(reversed, ENTRIES).map((entry) => (typeof entry === "string" ? entry : (entry as { value: string }).value));
    expect(values).toEqual(["parent", "other", "pear", "apple"]);
  });

  it("removing a row drops it", () => {
    expect(mergeEditedOptions([row({ origin: 0, label: "apple" })], ENTRIES)).toEqual(["apple"]);
  });

  it("children keep their stored values", () => {
    const parent = row({ origin: 3, label: "Parent", children: [row({ origin: 0, label: "Child renamed" })] });
    const [out] = mergeEditedOptions([parent], ENTRIES);
    expect(out).toMatchObject({ value: "parent", childOptions: [{ value: "c1", label: "Child renamed" }] });
  });

  it("a duplicate new label gets a number", () => {
    const [first, second] = mergeEditedOptions([row({ label: "Fig" }), row({ label: "Fig" })], ENTRIES);
    expect(first).toBe("Fig");
    expect(second).toBe("Fig 2");
  });

  it("inputs are not changed", () => {
    const rows = rowsFor();
    const copy = JSON.parse(JSON.stringify(rows));
    mergeEditedOptions(rows, ENTRIES);
    expect(rows).toEqual(copy);
  });

  it("nested choices are written on a plain text option and on a new row, not only on an imported object", () => {
    const child = { origin: null, label: "Made up child", defaultSelected: false, requiredSelected: false, allowTextInput: false, textInputLabel: null, tooltipText: null, bodyHtml: null, childSelectionMode: "multiple" as const };
    const result = mergeEditedOptions([row({ origin: 0, label: "apple", children: [child] }), row({ label: "Brand new", children: [child] })], ENTRIES) as Record<string, unknown>[];
    expect(result[0]).toEqual({ value: "apple", label: "apple", childOptions: ["Made up child"] });
    expect(result[1]).toEqual({ value: "Brand new", label: "Brand new", childOptions: ["Made up child"] });
  });

  it("refuses a panel whose list of stored values is no longer the stored list", () => {
    const entries = readFieldOptions(["red", "green", "yellow"]);
    const rows = [row({ origin: 0, label: "red" }), row({ origin: 1, label: "green" })];
    expect(() => mergeEditedOptions(rows, entries, ["red", "green"])).toThrow("These choices changed. Reload the page.");
    expect(mergeEditedOptions(rows, readFieldOptions(["red", "green"]), ["red", "green"])).toEqual(["red", "green"]);
  });
});
