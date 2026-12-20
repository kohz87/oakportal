import { describe, expect, it } from "vitest";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { readRepeatAnswers } from "./read-repeat-answers";
import { publicOption } from "../../../../tests/helpers/public-option";
import type { PublicFormField } from "./public-form-view";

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

const sectionOf = (validation: Record<string, unknown>, members: PublicFormField[] = [field({ key: "name" })]) =>
  readRepeatSections([field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation }), ...members, field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" })]);

// The posted form: one count and one control per entry, as the page renders them.
const posted = (entries: Record<string, string>[], count: number | string | null = entries.length) => {
  const form = new FormData();
  if (count !== null) form.set("repeat:dirs", String(count));
  entries.forEach((entry, index) => {
    for (const [key, value] of Object.entries(entry)) form.append("answer:" + key + "#" + index, value);
  });
  return form;
};

describe("readRepeatAnswers", () => {
  it("reads three entries in order, with a blank one kept", () => {
    const answers = readRepeatAnswers(posted([{ name: "Ann" }, { name: "" }, { name: "Cy" }]), sectionOf({ repeatMinItems: 1 }));
    expect(answers.name).toEqual(["Ann", "", "Cy"]);
  });

  it("reads nothing for a section whose count is not in the post (a post that does not carry it must not replace what is saved)", () => {
    const answers = readRepeatAnswers(posted([{ name: "Ann" }], null), sectionOf({ repeatMinItems: 1 }));
    expect(answers).toEqual({});
    expect(readRepeatAnswers(posted([{ name: "Ann" }], "many"), sectionOf({}))).toEqual({});
  });

  it("clips the count to fifty", () => {
    const form = posted([], 99);
    const answers = readRepeatAnswers(form, sectionOf({}));
    expect(answers.name).toHaveLength(50);
  });

  it("skips read-only and unsupported questions inside the section", () => {
    const members = [field({ key: "name" }), field({ key: "ro", isReadOnly: true }), field({ key: "pic", type: "FILE_UPLOAD" })];
    const answers = readRepeatAnswers(posted([{ name: "Ann" }]), sectionOf({}, members));
    expect(Object.keys(answers)).toEqual(["name"]);
  });

  it("ignores posted names the definition does not build", () => {
    const answers = readRepeatAnswers(posted([{ name: "Ann", stray: "x" }]), sectionOf({}));
    expect(answers).toEqual({ name: ["Ann"] });
  });

  it("reads each entry through the one posted-answer reader: Other text, phone code, time zone, a long text in full", () => {
    const members = [
      field({ key: "pick", type: "SINGLE_CHOICE", options: [publicOption("a", "A"), publicOption("other", "Other", { other: { label: "Say", placeholder: null } })] }),
      field({ key: "tel", inputType: "phone", validation: { splitPhoneCountryCode: true } }),
      field({ key: "at", inputType: "time_timezone" }),
      field({ key: "note", type: "LONG_TEXT" }),
    ];
    const form = new FormData();
    form.set("repeat:dirs", "2");
    form.set("answer:pick#1", "other");
    form.set("detail:pick#1:1", "Made up");
    form.set("answer:tel#1", "91234567");
    form.set("answer:tel#1:code", "+65");
    form.set("answer:at#1", "14:30");
    form.set("answer:at#1:zone", "Asia/Singapore");
    form.set("answer:note#1", "n".repeat(12000));
    const answers = readRepeatAnswers(form, sectionOf({}, members));
    expect(answers.pick?.[1]).toEqual({ value: "other", detailText: "Made up" });
    expect(answers.tel?.[1]).toBe("+65 91234567");
    expect(answers.at?.[1]).toBe("14:30 Asia/Singapore");
    expect((answers.note?.[1] as string).length).toBe(12000);
  });
});
