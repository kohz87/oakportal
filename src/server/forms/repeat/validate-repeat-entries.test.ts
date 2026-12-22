import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { AnswerField } from "@/server/forms/answer-types";
import { validateRepeatEntries } from "./validate-repeat-entries";

function field(key: string, extra: Partial<AnswerField> = {}): AnswerField {
  return {
    key,
    type: "SHORT_TEXT",
    label: key,
    isRequired: false,
    choices: [],
    mapTo: null,
    isIdNumber: false,
    condition: null,
    ...extra,
  };
}

function start(key: string, validation?: Record<string, unknown>): AnswerField {
  return field(key, {
    type: "PAGE_BREAK",
    inputType: "repeat_start",
    validation: readFieldValidation(validation),
  });
}

function end(key = "end"): AnswerField {
  return field(key, { type: "PAGE_BREAK", inputType: "repeat_end" });
}

describe("validateRepeatEntries", () => {
  it("reports a missing required answer only on the blank entry key", () => {
    const fields = [start("rep"), field("name", { isRequired: true }), end()];
    const result = validateRepeatEntries(fields, { name: ["Ann", ""] }, { mode: "submit", hiddenKeys: new Set() });
    expect(result.errors).toEqual({ "name#1": ["This question is required."] });
    expect(result.values.name).toEqual(["Ann", ""]);
  });

  it("skips validation for a required question hidden by an entry rule", () => {
    const fields = [
      start("rep"),
      field("kind", { type: "SINGLE_CHOICE", choices: ["Individual", "Corporate"] }),
      field("nric", {
        isRequired: true,
        isIdNumber: true,
        label: "NRIC",
        condition: { fieldKey: "kind", operator: "equals", value: "Individual" },
      }),
      end(),
    ];
    const result = validateRepeatEntries(
      fields,
      { kind: ["Individual", "Corporate"], nric: ["S1234567D", ""] },
      { mode: "submit", hiddenKeys: new Set() },
    );
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      kind: ["Individual", "Corporate"],
      nric: ["S1234567D", ""],
    });
  });

  it("normalises imported arrays with null holes and short arrays into dense arrays", () => {
    const fields = [start("rep"), field("name"), field("note"), end()];
    const result = validateRepeatEntries(
      fields,
      { name: ["Ann", null, "Bo"], note: ["first"] },
      { mode: "submit", hiddenKeys: new Set() },
    );
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      name: ["Ann", "", "Bo"],
      note: ["first", "", ""],
    });
  });

  it("checks email-labelled fields per entry", () => {
    const fields = [start("rep"), field("email", { label: "Email address" }), end()];
    const result = validateRepeatEntries(
      fields,
      { email: ["ann@example.com", "not-an-email"] },
      { mode: "submit", hiddenKeys: new Set() },
    );
    expect(result.errors).toEqual({ "email#1": ["Enter a valid email address."] });
    expect(result.values.email).toEqual(["ann@example.com", ""]);
  });

  it("enforces minItems and maxItems in submit mode and allows them in draft mode", () => {
    const minFields = [start("rep", { repeatMinItems: 2 }), field("name"), end()];
    const tooFew = validateRepeatEntries(minFields, { name: ["Ann"] }, { mode: "submit", hiddenKeys: new Set() });
    expect(tooFew.errors.rep).toEqual(["Add at least 2 entries."]);
    expect(validateRepeatEntries(minFields, { name: ["Ann"] }, { mode: "draft", hiddenKeys: new Set() }).errors).toEqual({});

    const maxFields = [start("rep", { repeatMaxItems: 2 }), field("name"), end()];
    const tooMany = validateRepeatEntries(maxFields, { name: ["Ann", "Bo", "Cy"] }, { mode: "submit", hiddenKeys: new Set() });
    expect(tooMany.errors.rep).toEqual(["You can add up to 2 entries."]);
    expect(validateRepeatEntries(maxFields, { name: ["Ann", "Bo", "Cy"] }, { mode: "draft", hiddenKeys: new Set() }).errors).toEqual({});
  });

  it("caps entries at 50 even if more are present", () => {
    const fields = [start("rep"), field("name"), end()];
    const names = Array.from({ length: 51 }, (_, i) => `Person ${i}`);
    const result = validateRepeatEntries(fields, { name: names }, { mode: "submit", hiddenKeys: new Set() });
    expect(result.values.name).toHaveLength(50);
  });

  it("ignores unsupported types inside a section even when marked required", () => {
    const fields = [
      start("rep"),
      field("name"),
      field("upload", { type: "FILE_UPLOAD", isRequired: true }),
      field("sig", { type: "SIGNATURE", isRequired: true }),
      end(),
    ];
    const result = validateRepeatEntries(fields, { name: ["Ann"] }, { mode: "submit", hiddenKeys: new Set() });
    expect(result.errors).toEqual({});
    expect(Object.keys(result.values)).toEqual(["name"]);
  });

  it("handles ID number slots in draft mode including carried objects and cleared markers", () => {
    const fields = [start("rep"), field("nric", { label: "NRIC", isIdNumber: true, isRequired: true }), end()];
    const carried = { nric: [null, { masked: "S••••567D", encrypted: "enc-payload" }, null] };
    const result = validateRepeatEntries(
      fields,
      { nric: [" s1234567d ", "", "bad!"] },
      { mode: "draft", hiddenKeys: new Set(), carried },
    );
    expect(result.errors).toEqual({});
    expect(result.values.nric).toEqual([
      "S1234567D",
      { masked: "S••••567D", encrypted: "enc-payload" },
      { masked: "Not valid, asked again", cleared: true, reason: "invalid" },
    ]);
  });

  it("counts a required ID number already kept on the draft as answered (the page checks a saved draft this way)", () => {
    const fields = [start("rep"), field("nric", { label: "NRIC", isIdNumber: true, isRequired: true }), end()];
    const kept = { masked: "S••••567D", encrypted: "enc-payload" };
    const result = validateRepeatEntries(fields, { nric: [kept, ""] }, { mode: "submit", hiddenKeys: new Set() });
    expect(result.errors).toEqual({ "nric#1": ["This question is required."] });
    expect(result.values.nric[0]).toEqual(kept);
  });

  it("keeps clipped typed text and clears invalid single choices in draft mode", () => {
    const fields = [
      start("rep"),
      field("email", { label: "Email" }),
      field("role", { type: "DROPDOWN", choices: ["Director"] }),
      end(),
    ];
    const result = validateRepeatEntries(
      fields,
      { email: ["  bad-email  "], role: ["Other"] },
      { mode: "draft", hiddenKeys: new Set() },
    );
    expect(result.errors).toEqual({});
    expect(result.values).toEqual({
      email: ["bad-email"],
      role: [""],
    });
  });

  it("returns no values or errors when the section start key is in hiddenKeys", () => {
    const fields = [start("rep"), field("name", { isRequired: true }), end()];
    const result = validateRepeatEntries(fields, { name: [""] }, { mode: "submit", hiddenKeys: new Set(["rep"]) });
    expect(result).toEqual({ values: {}, errors: {} });
  });

  it("validates multiple-choice entries as arrays and rejects invalid choices on submit", () => {
    const fields = [start("rep"), field("roles", { type: "MULTIPLE_CHOICE", choices: ["Director", "Shareholder"] }), end()];
    const valid = validateRepeatEntries(
      fields,
      { roles: [["Director"], ["Shareholder"]] },
      { mode: "submit", hiddenKeys: new Set() },
    );
    expect(valid.errors).toEqual({});
    expect(valid.values.roles).toEqual([["Director"], ["Shareholder"]]);

    const invalid = validateRepeatEntries(
      fields,
      { roles: [["Bogus"]] },
      { mode: "submit", hiddenKeys: new Set() },
    );
    expect(invalid.errors).toEqual({ "roles#0": ["Choose from the list."] });
    expect(invalid.values.roles).toEqual([[]]);
  });

  it("validates a legacy flat single row as entry 0", () => {
    const fields = [start("rep"), field("name", { isRequired: true }), end()];
    const result = validateRepeatEntries(fields, { name: "Ann" }, { mode: "submit", hiddenKeys: new Set() });
    expect(result.errors).toEqual({});
    expect(result.values.name).toEqual(["Ann"]);
  });

  it("skips count rules when a section has no answerable members", () => {
    const fields = [start("rep", { repeatMinItems: 2 }), field("info", { type: "PARAGRAPH" }), end()];
    expect(validateRepeatEntries(fields, {}, { mode: "submit", hiddenKeys: new Set() })).toEqual({
      values: {},
      errors: {},
    });
  });
});
