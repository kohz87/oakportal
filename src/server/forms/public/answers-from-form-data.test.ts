import { describe, expect, it } from "vitest";
import { answersFromFormData } from "./answers-from-form-data";
import { readRuleAnswers } from "./read-rule-answers";
import { publicOption } from "../../../../tests/helpers/public-option";
import type { PublicFormField } from "./public-form-view";

function field(key: string, type: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: "id-" + key,
    key,
    type,
    label: key,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    ...extra,
  };
}

describe("answersFromFormData", () => {
  it("reads only the form's own questions, trimmed, under their prefixed names", () => {
    const form = new FormData();
    form.set("answer:full_name", "  Mei Ling Tan  ");
    form.append("answer:interests", "tax");
    form.append("answer:interests", "audit");
    form.set("answer:not_a_field", "ignored");
    form.set("draft", "token-that-is-not-an-answer");
    const fields = [field("full_name", "SHORT_TEXT"), field("interests", "MULTIPLE_CHOICE"), field("note", "PARAGRAPH")];
    expect(answersFromFormData(form, fields)).toEqual({ full_name: "Mei Ling Tan", interests: ["tax", "audit"] });
  });

  // Changed on purpose: a long answer used to be cut at 5000 characters and accepted. It now reaches validation whole (up to
  // one over the question's own limit), so a too-long answer is refused instead of silently shortened.
  it("never cuts an answer inside its limit, and leaves file questions to the file handling", () => {
    const form = new FormData();
    form.set("answer:essay", "x".repeat(6000));
    form.set("answer:passport", "not-a-file");
    const answers = answersFromFormData(form, [field("essay", "LONG_TEXT"), field("passport", "FILE_UPLOAD")]);
    expect(String(answers.essay)).toHaveLength(6000);
    expect("passport" in answers).toBe(false);
  });

  it("counts a posted line break as one character, as the browser does, so 20,000 shown characters are 20,000 stored", () => {
    const line = "a".repeat(99) + "\n";
    const shown = line.repeat(200).slice(0, 20000);
    const form = new FormData();
    form.set("answer:essay", shown.replace(/\n/g, "\r\n"));
    const answers = answersFromFormData(form, [field("essay", "LONG_TEXT")]);
    expect(String(answers.essay)).toBe(shown.trim());
    expect(String(answers.essay).includes("\r")).toBe(false);
  });

  it("reads one character over the limit so validation can refuse it, and no more", () => {
    const form = new FormData();
    form.set("answer:essay", "x".repeat(30000));
    form.set("answer:name", "y".repeat(900));
    const answers = answersFromFormData(form, [field("essay", "LONG_TEXT"), field("name", "SHORT_TEXT")]);
    expect(String(answers.essay)).toHaveLength(20001);
    expect(String(answers.name)).toHaveLength(501);
  });

  it("reads a locked box with outer spaces the way the browser does, trimmed", () => {
    const f = field("sw", "MULTIPLE_CHOICE", { options: [publicOption(" MB ", "MB", { requiredSelected: true })] });
    expect(answersFromFormData(new FormData(), [f]).sw).toEqual(["MB"]);
    expect(readRuleAnswers([{ name: "answer:sw", type: "checkbox", value: " MB ", checked: true }], [f], new Set()).sw).toEqual(["MB"]);
  });

  it("keeps a long choice whole so it still matches the stored wording", () => {
    const long = "I agree " + "x".repeat(592);
    const opt = publicOption(long);
    const form = new FormData();
    form.set("answer:pick", long);
    form.append("answer:many", long);
    expect(answersFromFormData(form, [field("pick", "SINGLE_CHOICE", { options: [opt] })]).pick).toBe(long);
    expect(answersFromFormData(form, [field("drop", "DROPDOWN", { options: [opt] })]).drop).toBe("");
    expect(answersFromFormData(form, [field("many", "MULTIPLE_CHOICE", { options: [opt] })]).many).toEqual([long]);
    const locked = field("box", "MULTIPLE_CHOICE", { options: [{ ...opt, requiredSelected: true }] });
    expect(answersFromFormData(new FormData(), [locked]).box).toEqual([long]);
  });
});


describe("answersFromFormData for a repeating section", () => {
  const fields = [
    field("dirs", "PAGE_BREAK", { inputType: "repeat_start" }),
    field("name", "SHORT_TEXT"),
    field("kinds", "MULTIPLE_CHOICE", { options: [publicOption("a", "A"), publicOption("b", "B")] }),
    field("dirs_end", "PAGE_BREAK", { inputType: "repeat_end" }),
    field("note", "SHORT_TEXT"),
  ];

  it("reads every entry, one list per question with a slot per entry, and not a single flat row", () => {
    const form = new FormData();
    form.set("repeat:dirs", "3");
    form.set("answer:name#0", "Ann");
    form.set("answer:name#2", "Cy");
    form.append("answer:kinds#1", "a");
    form.append("answer:kinds#1", "b");
    form.set("answer:note", "kept");
    form.set("answer:name", "a flat post is not an entry");
    expect(answersFromFormData(form, fields)).toEqual({ name: ["Ann", "", "Cy"], kinds: [[], ["a", "b"], []], note: "kept" });
  });
});
