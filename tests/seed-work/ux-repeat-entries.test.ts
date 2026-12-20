import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { buildRepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { answerDisplay } from "@/app/(staff)/documents/forms/_lib/answer-display";
import { validateFormAnswers } from "@/server/forms/validate-form-answers";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import { makeUxField } from "../../prisma/seed-data/forms/ux/make-ux-field";
import { REPEAT_FORM } from "../../prisma/seed-data/forms/ux/repeat-form";

// The made-up "ZZ UX TEST Repeat and uploads" form keeps its repeat answers as Oakcloud did (one list per question). They must read back.
const fields = REPEAT_FORM.fields.map((def, index) => ({ id: "f" + index, ...makeUxField(def, index + 1), condition: def.condition ?? null }) as unknown as FormField);
const section = readRepeatSections(fields)[0]!;

describe("seeded repeat responses read back as entries", () => {
  it("reads the settings the form stores, under the keys Oakcloud used", () => {
    expect(section.settings).toMatchObject({ minItems: 1, maxItems: 4, addLabel: "Add shareholder", itemLabel: "Shareholder", total: { fieldKey: "share_pct", suffix: "%", target: 100 } });
  });

  it("gives every stored entry its own card, in order, named by the item label", () => {
    for (const response of REPEAT_FORM.responses ?? []) {
      const names = response.answers.share_name as string[];
      const cards = buildRepeatEntries(section, fields, response.answers);
      expect(cards.entries.map((card) => card.title)).toEqual(names.map((_, index) => "Shareholder " + (index + 1)));
      expect(cards.entries[0]!.rows.map((row) => row.value)).toContain(names[0]);
    }
  });

  it("shows the name of the person who signs, not the id the answer holds", () => {
    const answers = REPEAT_FORM.responses![2]!.answers;
    const signer = fields.find((field) => field.key === "sign_person")!;
    expect(answerDisplay(answers.sign_person, signer, fields, answers)).toBe("Test Holder E");
  });

  it("passes the submit check for every stored shape (a response that was valid still reads)", () => {
    const answerFields = toAnswerFields(fields).filter((field) => field.type !== "FILE_UPLOAD");
    for (const response of REPEAT_FORM.responses ?? []) {
      expect(() => validateFormAnswers(answerFields, { ...response.answers })).not.toThrow();
    }
  });
});
