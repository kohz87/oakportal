import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { answerCellText } from "@/server/forms/responses/answer-cell-text";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { buildAskedQuestions } from "./build-asked-questions";
import { responseQuestions } from "./response-questions";

const field = (key: string, patch: Partial<FormField> = {}): FormField =>
  ({ id: "id-" + key, workspaceId: "w", formId: "f", key, type: "SHORT_TEXT", label: "Question " + key, placeholder: null, subtext: null, helpText: null, inputType: null, options: null, optionPresetId: null, validation: null, condition: null, isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, position: 0, createdAt: new Date(0), updatedAt: new Date(0), ...patch }) as FormField;
// Through JSON, as the column stores it.
const ask = (fields: FormField[], answers: Record<string, unknown>) => JSON.parse(JSON.stringify(buildAskedQuestions(fields, answers))) as unknown;
const keys = (fields: FormField[]) => fields.map((entry) => entry.key);
const START = field("dirs", { type: "PAGE_BREAK", inputType: "repeat_start", label: "Directors", validation: { repeatItemLabel: "Director" } });
const END = field("dirs_end", { type: "PAGE_BREAK", inputType: "repeat_end", label: null });

describe("responseQuestions", () => {
  it("keeps the wording, the choices and the order a response was asked, whatever the form says now", () => {
    const was = [field("pep", { type: "SINGLE_CHOICE", label: "Are you a politically exposed person?", options: { choices: [{ value: "n", label: "No" }, { value: "y", label: "Yes" }] } }), field("why")];
    const asked = ask(was, { pep: "n" });
    const today = [field("why"), field("pep", { type: "SINGLE_CHOICE", label: "Are you free of any PEP links?", options: { choices: [{ value: "n", label: "Not at all" }] } }), field("later")];
    const read = responseQuestions({ today, asked, answers: { pep: "n" } });
    expect(read.wordingKept).toBe(true);
    expect(read.fields.map((entry) => entry.label)).toEqual(["Are you a politically exposed person?", "Question why"]);
    expect(answerCellText(read.fields[0]!, "n", read.fields, new Map())).toBe("No");
    expect(read.removed).toEqual([]);
  });

  it("every answer that holds something belongs to exactly one question, asked in its own words, after any edit of the form", () => {
    const type = fc.constantFrom("SHORT_TEXT", "LONG_TEXT", "SINGLE_CHOICE", "FILE_UPLOAD", "SIGNATURE", "HIDDEN");
    const question = fc.record({ type, label: fc.string({ minLength: 1, maxLength: 12 }), answered: fc.boolean(), fate: fc.constantFrom("keep", "reword", "remove", "block", "hidden") });
    fc.assert(
      fc.property(fc.array(question, { minLength: 1, maxLength: 9 }), fc.nat(9), fc.nat(9), fc.boolean(), fc.boolean(), (list, from, size, reverse, kept) => {
        const questions = list.map((entry, index) => field("q" + index, { type: entry.type as FormField["type"], label: entry.label }));
        // Some of them stand in a repeating section.
        const at = Math.min(from, questions.length);
        const was = [...questions.slice(0, at), START, ...questions.slice(at, at + size), END, ...questions.slice(at + size)];
        const inside = new Set(keys(questions.slice(at, at + size)));
        const answers = Object.fromEntries(list.flatMap((entry, index) => (entry.answered ? [["q" + index, inside.has("q" + index) ? ["one", "two"] : "one"]] : [])));
        const fate = new Map(list.map((entry, index) => ["q" + index, entry.fate]));
        const today = was
          .filter((entry) => fate.get(entry.key) !== "remove")
          .map((entry) => {
            const now = fate.get(entry.key);
            // Removed, and something that asks nothing was added since under the same key.
            if (now === "block" || now === "hidden") return field(entry.key, { id: "new-" + entry.key, type: now === "block" ? "PARAGRAPH" : "HIDDEN", label: "Something else" });
            return now === "reword" ? { ...entry, label: "Something else" } : entry;
          });
        if (reverse) today.reverse();
        const read = responseQuestions({ today, asked: kept ? ask(was, answers) : null, answers });
        for (const key of Object.keys(answers)) {
          const now = fate.get(key);
          // With no stored wording nobody can tell a hidden question that took the key from one that was always hidden: it is shown as that.
          const gone = now === "remove" || now === "block" || (now === "hidden" && kept && was.find((entry) => entry.key === key)!.type !== "HIDDEN");
          expect(read.fields.filter((entry) => entry.key === key && entry.type !== "PARAGRAPH")).toHaveLength(gone ? 0 : 1);
          expect(read.removed.filter((entry) => entry.key === key)).toHaveLength(gone ? 1 : 0);
          if (kept) expect([...read.fields, ...read.removed].find((entry) => entry.key === key)!.label).toBe(was.find((entry) => entry.key === key)!.label);
        }
        if (!kept) expect(read.fields).toEqual(today);
      }),
    );
  });

  it("keeps a removed question of a repeating section in its entries, and the section whole when every question is gone", () => {
    const was = [START, field("name"), field("role"), END, field("last")];
    const answers = { name: ["Mei", "Kumar"], role: ["Chair", "Member"], last: "x" };
    const asked = ask(was, answers);
    const one = responseQuestions({ today: [START, field("name"), END, field("last")], asked, answers });
    expect(keys(one.fields)).toEqual(["dirs", "name", "dirs_end", "last"]);
    expect(readRepeatSections(one.removed)[0]).toMatchObject({ settings: { itemLabel: "Director" }, fields: [{ key: "role" }] });
    const all = responseQuestions({ today: [field("last")], asked, answers });
    expect(keys(all.fields)).toEqual(["last"]);
    expect(keys(all.removed)).toEqual(["dirs", "name", "role", "dirs_end"]);
  });

  it("does not list a question its rule hid, and lists one that was answered all the same", () => {
    const hidden = field("why", { condition: { fieldKey: "pep", operator: "equals", value: "yes" } });
    expect(keys(responseQuestions({ today: [], asked: ask([field("pep"), hidden], { pep: "no" }), answers: { pep: "no" } }).removed)).toEqual(["pep"]);
    expect(keys(responseQuestions({ today: [], asked: ask([field("pep"), hidden], { pep: "no", why: "x" }), answers: { pep: "no", why: "x" } }).removed)).toEqual(["pep", "why"]);
  });

  it("copies a long list down to the choices picked, so 2,000 codes are not stored with every response", () => {
    const choices = Array.from({ length: 2000 }, (_, index) => ({ value: "c" + index, label: "Country " + index }));
    const list = field("country", { type: "DROPDOWN", options: { choices } });
    const asked = ask([list], { country: "c77" }) as { questions: { choices: unknown[]; choicesLeftOut: number }[] };
    expect(asked.questions[0]).toMatchObject({ choices: [{ value: "c77", label: "Country 77" }], choicesLeftOut: 1999 });
    const read = responseQuestions({ today: [{ ...list, options: { choices: [{ value: "c77", label: "Renamed" }] } }], asked, answers: { country: "c77" } });
    expect(answerCellText(read.fields[0]!, "c77", read.fields, new Map())).toBe("Country 77");
  });

  it("an ID number question stays one, under its old name and under its new one, and an ID number in the wording is masked", () => {
    const answers = { ref: "K1234567", nric: { masked: "S••••567A", encrypted: "enc" } };
    const asked = ask([field("ref", { label: "Reference for S1234567A" }), field("nric", { label: "NRIC number" })], answers);
    const read = responseQuestions({ today: [field("ref", { label: "Passport number" })], asked, answers });
    expect(read.fields.map(isIdNumberField)).toEqual([true]);
    expect(read.fields[0]!.label).toBe("Reference for S••••567A");
    expect(read.removed.map(isIdNumberField)).toEqual([true]);
    // With no stored wording the kind is read from the answer itself.
    const old = responseQuestions({ today: [], asked: null, answers: { some_no: answers.nric } });
    expect(old.removed.map(isIdNumberField)).toEqual([true]);
    expect(JSON.stringify([read, old])).not.toContain("S1234567A");
  });

  it("names an answer with no question left after its key, and knows a file by the files of the response", () => {
    const read = responseQuestions({ today: [], asked: null, answers: { nominee_for: "Mr X", proof: ["file-1"], blank: "" }, fileKeys: ["proof", null] });
    expect(read.removed.map((entry) => [entry.label, entry.type])).toEqual([["Nominee for", "LONG_TEXT"], ["Proof", "FILE_UPLOAD"]]);
    expect(read.wordingKept).toBe(false);
  });

  it("reads anything stored without throwing, and never loses an answer over it", () => {
    fc.assert(
      fc.property(fc.anything(), (junk) => {
        const read = responseQuestions({ today: [field("a")], asked: { v: 1, questions: [junk] }, answers: { a: "1", b: "2" } });
        const all = keys([...read.fields, ...read.removed]);
        expect(all).toContain("a");
        expect(all).toContain("b");
      }),
    );
  });

  it("counts plain text under a key that names an ID number as one, and not a file, a choice or a signature", () => {
    const answers = { passport_number: "K1234567", nric: ["K1234567", null], passport: ["file-1"], id_no: { value: "a", label: "A" }, fin: "data:image/png;base64,iVBORw0KGgo=", notes: "x" };
    const read = responseQuestions({ today: [], asked: null, answers, fileKeys: ["passport"] });
    expect(read.removed.filter(isIdNumberField).map((entry) => entry.key)).toEqual(["passport_number", "nric"]);
    expect([...read.leftovers].sort()).toEqual(Object.keys(answers).sort());
  });
});
