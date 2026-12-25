import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readRulesPatch } from "../_lib/read-rules-patch";
import type { EditableField } from "../_lib/editable-field";
import { rulesPatchSchema } from "@/server/forms/field-rules/rules-patch-schema";
import { planRulesSave } from "@/server/forms/field-rules/plan-rules-save";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";
import { FieldRulesFields } from "./FieldRulesFields";
import { UploadFileNameField } from "./UploadFileNameField";

// What a browser would post for the rules tab, read from its markup (no DOM here): text and hidden boxes by value, ticked boxes,
// and the chosen (else first) option of each select.
function posted(html: string): FormData {
  const attr = (tag: string, name: string): string | null => new RegExp("\\s" + name + '="([^"]*)"').exec(tag)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#x27;/g, "'") ?? null;
  const form = new FormData();
  for (const tag of html.match(/<input[^>]*>/g) ?? []) {
    const name = attr(tag, "name");
    if (name === null || tag.includes("disabled")) continue;
    const type = attr(tag, "type") ?? "text";
    if ((type === "checkbox" || type === "radio") && !/\schecked(=|\s|\/|>)/.test(tag)) continue;
    form.append(name, attr(tag, "value") ?? (type === "checkbox" ? "on" : ""));
  }
  for (const select of html.match(/<select[\s\S]*?<\/select>/g) ?? []) {
    const name = attr(select, "name");
    const options = select.match(/<option[^>]*>/g) ?? [];
    const chosen = options.find((option) => /\sselected(=|\s|>)/.test(option)) ?? options[0];
    if (name !== null && chosen) form.append(name, attr(chosen, "value") ?? "");
  }
  return form;
}

const base: EditableField = { id: "q", version: "v1", key: "q", label: "Q", type: "SHORT_TEXT", isRequired: false, choices: [], mapTo: null, presetId: null, condition: null };
const dateFields = [{ key: "start", label: "Start" }];

const CASES: [string, Partial<EditableField>, Record<string, unknown>][] = [
  ["upload types out of order, an alias and a type Oakportal cannot check", { type: "FILE_UPLOAD" }, { allowedMimeTypes: ["image/png", "application/pdf", "image/jpg", "video/mp4"], maxFileSizeMb: 50 }],
  ["upload with an image wildcard", { type: "FILE_UPLOAD" }, { allowedMimeTypes: ["image/*", "video/mp4"], allowMultipleFiles: true }],
  ["upload with nothing stored", { type: "FILE_UPLOAD" }, {}],
  ["upload with a file name", { type: "FILE_UPLOAD" }, { uploadFileNameTemplate: "Identification card [name]" }],
  ["upload with an imported file name that has outer spaces", { type: "FILE_UPLOAD" }, { uploadFileNameTemplate: " [name] card " }],
  ["a phone default and a zone outside the lists", { inputType: "phone" }, { phoneDefaultCountryCode: "+999", splitPhoneCountryCode: true }],
  ["a time default outside the list", { inputType: "time_timezone" }, { timezoneDefault: "Pacific/Auckland" }],
  ["a date today with a relative bound and a date default", { inputType: "date" }, { minDate: "today", maxDateFieldKey: "start", maxDateOffsetMonths: 2, maxDateOffsetDays: -1, defaultToday: true }],
  ["a conditional offset and a formula", { inputType: "date" }, { minDateFieldKey: "start", minDateOffsetDaysWhen: { fieldKey: "x", equals: "y", offsetDays: 3 }, minFormula: "a+b" }],
  ["a number with an exact value", { inputType: "number" }, { min: 1, max: 9.5, equal: 4, defaultValue: "1,000" }],
  ["text rules", { inputType: "email" }, { minLength: 3, maxLength: 80, startsWith: "ab", notContainsText: "x" }],
  ["a fixed minimum and a count from another date on the same end", { inputType: "date" }, { minDate: "today", minDateFieldKey: "start", minDateOffsetDays: 14 }],
  ["a fixed maximum and a count from another date on the same end", { inputType: "date" }, { maxDate: "2027-06-30", maxDateFieldKey: "start", maxDateOffsetMonths: 1 }],
  ["a count from a question that is not in the date list", { inputType: "date" }, { minDateFieldKey: "gone", minDateOffsetDays: 5 }],
  ["a text rule with a trailing space", { inputType: "text" }, { startsWith: "Mr ", endsWith: " Ltd" }],
  ["a long text with a multi-line default", { type: "LONG_TEXT" }, { defaultValue: "Line one\nLine two" }],
  ["a dropdown default that is one of its choices", { type: "DROPDOWN", ruleChoices: [{ value: "a", label: "A" }, { value: "b", label: "B" }] }, { defaultValue: "b" }],
];

describe("the Rules tab posts nothing that changes an imported question on a plain save", () => {
  for (const [name, field, stored] of CASES) {
    it(name, () => {
      const html = renderToStaticMarkup(<FieldRulesFields field={{ ...base, ...field, rules: readFieldValidation(stored) }} dateFields={dateFields} allFields={[]} />);
      expect(readRulesPatch(posted(html))).toEqual({});
    });
  }
});

describe("the Rules tab default boxes", () => {
  const render = (field: Partial<EditableField>, stored: Record<string, unknown>) =>
    renderToStaticMarkup(<FieldRulesFields field={{ ...base, ...field, rules: readFieldValidation(stored) }} dateFields={dateFields} allFields={[]} />);
  it("shows a number default such as 1,000 in a plain text box, as stored", () => {
    const html = render({ inputType: "number" }, { defaultValue: "1,000" });
    expect(html).toMatch(/<input[^>]*name="rule:defaultValue"[^>]*value="1,000"|<input[^>]*value="1,000"[^>]*name="rule:defaultValue"/);
    expect(html).not.toMatch(/<input[^>]*type="number"[^>]*rule:defaultValue/);
  });
  it("shows a multi-line default in a text area with both lines", () => {
    const html = render({ type: "LONG_TEXT" }, { defaultValue: "Line one\nLine two" });
    expect(html).toMatch(/<textarea[^>]*name="rule:defaultValue"[^>]*>Line one\nLine two<\/textarea>/);
  });
});

describe("the Rules tab on an imported question", () => {
  it("does not mark a stored upload limit above 25 MB as invalid, so the question can still be saved", () => {
    const html = renderToStaticMarkup(<FieldRulesFields field={{ ...base, type: "FILE_UPLOAD", rules: readFieldValidation({ maxFileSizeMb: 50 }) }} dateFields={[]} allFields={[]} />);
    const box = /<input[^>]*name="rule:maxFileSizeMb"[^>]*>/.exec(html)?.[0] ?? "";
    expect(box).toContain('value="50"');
    expect(box).not.toContain("max=");
  });
  it("offers a dropdown's own choices as its default", () => {
    const choices = [{ value: "a", label: "Option A" }];
    const html = renderToStaticMarkup(<FieldRulesFields field={{ ...base, type: "DROPDOWN", ruleChoices: choices, rules: readFieldValidation({}) }} dateFields={[]} allFields={[]} />);
    expect(html).toContain('name="rule:defaultValue"');
    expect(html).toContain("Option A");
  });
  it("shows both ends of a date question with a fixed limit and a count from another date", () => {
    const html = renderToStaticMarkup(<FieldRulesFields field={{ ...base, inputType: "date", rules: readFieldValidation({ minDate: "today", minDateFieldKey: "start" }) }} dateFields={dateFields} allFields={[]} />);
    expect(html).toContain('name="rule:minDateFieldKey"');
    expect(html).toContain('name="date-mode:min"');
  });
});

describe("the file name of an upload question, from the Rules tab to what is stored", () => {
  // The same three steps a save takes: read the posted boxes, check them, work out the stored rules.
  const save = (stored: Record<string, unknown>, typed: string) => {
    const html = renderToStaticMarkup(<FieldRulesFields field={{ ...base, type: "FILE_UPLOAD", rules: readFieldValidation(stored) }} dateFields={[]} allFields={[]} />);
    const form = posted(html);
    expect(form.has("rule:uploadFileNameTemplate")).toBe(true);
    form.set("rule:uploadFileNameTemplate", typed);
    const rules = rulesPatchSchema.parse(readRulesPatch(form).rules);
    return planRulesSave({ key: "q", type: "FILE_UPLOAD", inputType: null, validation: stored as never }, { rules }, []).validation;
  };

  it("stores a typed name, trimmed", () => {
    expect(save({}, "  Identification card ")).toEqual({ uploadFileNameTemplate: "Identification card" });
  });

  it("clears the name when the box is emptied, keeping the other rules", () => {
    expect(save({ uploadFileNameTemplate: "Card", maxFileSizeMb: 5 }, "")).toEqual({ maxFileSizeMb: 5 });
  });

  it("refuses a name of more than 240 characters", () => {
    expect(() => save({}, "a".repeat(241))).toThrow();
  });

  it("offers the other questions to insert, not files or questions in a repeating section", () => {
    const all: EditableField[] = [
      { ...base, key: "name", label: "Full name" },
      { ...base, key: "q", type: "FILE_UPLOAD" },
      { ...base, key: "director", sectionTitle: "Directors" },
    ];
    const tree = FieldRulesFields({ field: { ...base, type: "FILE_UPLOAD", rules: readFieldValidation({}) }, dateFields: [], allFields: all });
    const box = findElements(tree, (element) => element.type === UploadFileNameField)[0]!;
    expect(box.props.questions).toEqual([{ key: "name", label: "Full name" }]);
    expect(box.props.keys).toEqual(["name", "q", "director"]);
  });
});
