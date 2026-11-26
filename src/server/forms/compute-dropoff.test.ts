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
});
