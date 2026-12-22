import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { listPublishReadiness } from "./list-publish-readiness";

type Question = Parameters<typeof listPublishReadiness>[0]["questions"][number];

const question = (overrides: Partial<Question> & { key: string }): Question => ({
  id: "q-" + overrides.key,
  label: "Question " + overrides.key,
  type: "SHORT_TEXT",
  inputType: null,
  options: null,
  condition: null,
  validation: null,
  isRequired: false,
  optionPresetId: null,
  ...overrides,
});

const settings = (patch: Record<string, unknown> = {}) => ({ responseTable: { summaryFieldKeys: ["name"] }, ...patch });
const run = (questions: Question[], status: "DRAFT" | "PUBLISHED" = "DRAFT", stored: unknown = settings()) =>
  listPublishReadiness({ status, questions, settings: stored });

describe("listPublishReadiness", () => {
  it("blocks a form with no questions", () => {
    expect(run([]).blockers).toEqual([{ message: "Add at least one question before publishing." }]);
  });

  it("blocks a rule that points at a question that is not there, and names the question", () => {
    const readiness = run([question({ key: "name", label: "Full name", condition: { fieldKey: "missing", equals: "x" } })]);
    expect(readiness.blockers).toHaveLength(1);
    expect(readiness.blockers[0].message).toContain("Full name");
    expect(readiness.blockers[0].fieldId).toBe("q-name");
  });

  it("does not block a published form with duplicate choice values", () => {
    const duplicate = question({ key: "pick", type: "SINGLE_CHOICE", options: [{ label: "Yes", value: "Y" }, { label: "Yes again", value: "Y" }] });
    expect(run([duplicate], "PUBLISHED").blockers).toEqual([]);
    expect(run([duplicate], "DRAFT").blockers.map((item) => item.message).join(" ")).toContain("choices that save the same answer");
  });

  it("warns for an unlabelled short text, and only warns", () => {
    const readiness = run([question({ key: "a", label: null })]);
    expect(readiness.blockers).toEqual([]);
    expect(readiness.warnings.map((item) => item.message)).toContain("A question has no label. Add one so people know what to answer.");
  });

  it("says nothing about an unlabelled paragraph with its own text", () => {
    const readiness = run([question({ key: "intro", label: null, type: "PARAGRAPH", hint: "Some text" }), question({ key: "name" })]);
    expect(readiness.warnings.filter((item) => item.fieldId === "q-intro")).toEqual([]);
  });

  it("warns for two keys that differ only in capitals", () => {
    const readiness = run([question({ key: "A" }), question({ key: "a" })]);
    expect(readiness.warnings.some((item) => item.message.includes("differ only in capitals"))).toBe(true);
  });

  it("warns for an upload with no size limit, and not one with a limit", () => {
    const noLimit = run([question({ key: "file", type: "FILE_UPLOAD", validation: {} }), question({ key: "name" })]);
    expect(noLimit.warnings.some((item) => item.fieldId === "q-file")).toBe(true);
    const withLimit = run([question({ key: "file", type: "FILE_UPLOAD", validation: { maxFileSizeMb: 5 } }), question({ key: "name" })]);
    expect(withLimit.warnings.some((item) => item.fieldId === "q-file")).toBe(false);
  });

  it("warns for save for later with no email question, and not when an email question or an email label is there", () => {
    const stored = settings({ saveAndContinue: true });
    expect(run([question({ key: "name" })], "DRAFT", stored).warnings.some((item) => item.message.includes("Save for later"))).toBe(true);
    expect(run([question({ key: "mail", inputType: "email", label: "Your address" })], "DRAFT", stored).warnings.some((item) => item.message.includes("Save for later"))).toBe(false);
    expect(run([question({ key: "contact", label: "Contact email" })], "DRAFT", stored).warnings.some((item) => item.message.includes("Save for later"))).toBe(false);
  });

  it("warns when no questions are chosen for the response table", () => {
    const readiness = run([question({ key: "name" })], "DRAFT", settings({ responseTable: { summaryFieldKeys: [] } }));
    expect(readiness.warnings.some((item) => item.message.includes("response table"))).toBe(true);
  });

  it("still lets a form that publishes today pass", () => {
    const readiness = run(
      [
        question({ key: "a", label: null }),
        question({ key: "file", label: "Upload", type: "FILE_UPLOAD", validation: {} }),
      ],
      "DRAFT",
      settings({ saveAndContinue: false, responseTable: { summaryFieldKeys: ["a"] } }),
    );
    expect(readiness.blockers).toEqual([]);
  });

  it("names at most three questions with unchecked rules in one sentence, then says how many more", () => {
    const bad = (key: string) => question({ key, label: "Bad " + key, condition: { fieldKey: "missing", equals: "x" } });
    const readiness = run([bad("a"), bad("b"), bad("c"), bad("d"), bad("e")]);
    expect(readiness.blockers).toHaveLength(1);
    expect(readiness.blockers[0].message).toMatch(/5 questions have show or hide rules that Oakportal cannot check \(Bad a, Bad b, Bad c and 2 more\)/);
  });

  it("property: a dropdown linked to a list with no choices is warned about, and refused only when required, not open to typed answers and not yet published", () => {
    fc.assert(
      fc.property(
        fc.record({
          choices: fc.constantFrom<unknown>({ choices: [] }, [], { choices: [], mapTo: "contact.nationality" }, { choices: [{ label: "A", value: "a" }] }),
          isRequired: fc.boolean(),
          isReadOnly: fc.boolean(),
          validation: fc.constantFrom<unknown>(null, { allowCustomOption: true }),
          optionPresetId: fc.constantFrom(null, "list-1"),
          status: fc.constantFrom("DRAFT" as const, "PUBLISHED" as const),
          type: fc.constantFrom("DROPDOWN" as const, "SHORT_TEXT" as const),
        }),
        ({ choices, status, ...rest }) => {
          const readiness = run([question({ key: "nat", label: "Nationality", options: choices, ...rest })], status);
          const empty = rest.type === "DROPDOWN" && rest.optionPresetId !== null && JSON.stringify(choices).includes("[]");
          const refused = empty && rest.isRequired && !rest.isReadOnly && rest.validation === null && status === "DRAFT";
          const said = (items: { message: string; fieldId?: string }[]) => items.filter((item) => item.message.includes("empty or missing")).map((item) => item.fieldId);
          expect(said(readiness.blockers)).toEqual(refused ? ["q-nat"] : []);
          expect(said(readiness.warnings)).toEqual(empty && !refused ? ["q-nat"] : []);
        },
      ),
    );
  });

  it("says nothing about the list of a dropdown whose choices come from a repeating section", () => {
    const fed = question({ key: "who", type: "DROPDOWN", isRequired: true, optionPresetId: "list-1", options: { choices: [] }, validation: { optionsFromRepeatFieldKey: "name" } });
    const readiness = run([fed]);
    expect([...readiness.blockers, ...readiness.warnings].filter((item) => item.message.includes("empty or missing"))).toEqual([]);
  });

  it("lists duplicate choices once for a draft: as a blocker, not also as a warning", () => {
    const duplicate = question({ key: "pick", label: "Pick one", type: "SINGLE_CHOICE", options: [{ label: "Yes", value: "Y" }, { label: "Yes again", value: "Y" }] });
    const readiness = run([duplicate], "DRAFT");
    expect(readiness.blockers).toHaveLength(1);
    expect(readiness.warnings.filter((item) => item.message.startsWith("Pick one"))).toEqual([]);
    expect(run([duplicate], "PUBLISHED").warnings.some((item) => item.message.startsWith("Pick one"))).toBe(true);
  });
});
