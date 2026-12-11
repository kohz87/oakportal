import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { computeDropoff } from "./compute-dropoff";

function field(key: string, extra: Partial<AnswerField> = {}): AnswerField {
  return { key, type: "SHORT_TEXT", label: key, isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, ...extra };
}

describe("computeDropoff", () => {
  const fields = [field("name"), field("email"), field("uen", { condition: { fieldKey: "email", equals: "yes" } }), field("note")];
  it("counts the first unanswered visible question per draft", () => {
    const rows = computeDropoff(fields, [{ name: "Mei Ling Tan" }, { name: "Arun Nair", email: "a@harbourline.example" }, {}]);
    expect(rows.map((row) => row.stopped)).toEqual([1, 1, 0, 1]);
  });
  it("skips hidden conditional questions and ignores complete drafts", () => {
    const rows = computeDropoff(fields, [{ name: "x", email: "no", note: "y" }, { name: "x", email: "yes", uen: "201912345A", note: "y" }]);
    expect(rows.every((row) => row.stopped === 0)).toBe(true);
  });
  it("skips a question hidden by an imported rule", () => {
    const imported = [field("kind"), field("detail", { condition: { fieldKey: "kind", operator: "equals", value: "Private" } })];
    expect(computeDropoff(imported, [{ kind: "Public" }]).map((row) => row.stopped)).toEqual([0, 0]);
  });
  it("counts how many people reached each question, submissions included", () => {
    const rows = computeDropoff(fields, [{ name: "Mei Ling Tan" }, { name: "Arun Nair", email: "a@harbourline.example" }, {}], 2);
    // Two submitted; one draft stopped at email, one at note (uen is hidden for it), and the empty draft at name.
    expect(rows.map((row) => row.reached)).toEqual([5, 4, 3, 3]);
    expect(rows.map((row) => row.stopped)).toEqual([1, 1, 0, 1]);
  });
});
