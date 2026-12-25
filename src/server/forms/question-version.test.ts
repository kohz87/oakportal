import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { questionVersion } from "./question-version";
import { requireQuestionUnchanged } from "./require-question-unchanged";

const field = { id: "f1", key: "name", label: "Name", type: "SHORT_TEXT", options: null, validation: { a: 1 }, condition: null, isRequired: false, layoutWidth: 100, position: 3, updatedAt: new Date(1) } as unknown as FormField;

describe("questionVersion", () => {
  it("changes with anything the panel edits, and not when the question is moved", () => {
    const version = questionVersion(field);
    for (const change of [{ label: "Full name" }, { isRequired: true }, { layoutWidth: 50 }, { validation: { a: 2 } }, { options: { mapTo: "company.name" } }, { condition: {} }] as Partial<FormField>[]) {
      expect(questionVersion({ ...field, ...change })).not.toBe(version);
    }
    expect(questionVersion({ ...field, position: 9, updatedAt: new Date(2) })).toBe(version);
  });

  it("refuses an old version and an empty one, and lets a caller with no page pass", () => {
    expect(() => requireQuestionUnchanged("", field)).toThrow("changed by someone else");
    expect(() => requireQuestionUnchanged(questionVersion({ ...field, label: "Old" }), field)).toThrow("changed by someone else");
    expect(() => requireQuestionUnchanged(questionVersion(field), field)).not.toThrow();
    expect(() => requireQuestionUnchanged(undefined, field)).not.toThrow();
  });
});
