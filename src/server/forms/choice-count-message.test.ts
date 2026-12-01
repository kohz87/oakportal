import { describe, expect, it } from "vitest";
import { choiceCountMessage } from "./choice-count-message";
import { addFormFieldSchema } from "./schemas";

describe("choiceCountMessage", () => {
  it("wants two different choices on single and multiple choice questions", () => {
    for (const type of ["SINGLE_CHOICE", "MULTIPLE_CHOICE"]) {
      expect(choiceCountMessage(type, [])).toBe("Add at least 2 different choices, one per line.");
      expect(choiceCountMessage(type, ["Yes"])).not.toBeNull();
      expect(choiceCountMessage(type, ["Yes", "yes", " YES "])).not.toBeNull();
      expect(choiceCountMessage(type, ["Yes", "No"])).toBeNull();
    }
  });
  it("leaves other question types alone", () => {
    expect(choiceCountMessage("SHORT_TEXT", [])).toBeNull();
    expect(choiceCountMessage("DROPDOWN", [])).toBeNull();
  });
});

describe("addFormFieldSchema choices", () => {
  const base = { formId: "f1", label: "Preferred contact" };
  it("refuses a choice question with fewer than two choices, naming the choices field", () => {
    const result = addFormFieldSchema.safeParse({ ...base, type: "SINGLE_CHOICE", choices: ["Email"] });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join("."))).toEqual(["choices"]);
  });
  it("accepts two choices, and a text question with none", () => {
    expect(addFormFieldSchema.safeParse({ ...base, type: "MULTIPLE_CHOICE", choices: ["Email", "Phone"] }).success).toBe(true);
    expect(addFormFieldSchema.safeParse({ ...base, type: "SHORT_TEXT" }).success).toBe(true);
  });

  it("accepts the choices the seed forms add their choice questions with", () => {
    expect(addFormFieldSchema.safeParse({ ...base, type: "SINGLE_CHOICE", choices: ["Director", "Alternate director", "Managing director"] }).success).toBe(true);
    expect(addFormFieldSchema.safeParse({ ...base, type: "SINGLE_CHOICE", choices: ["Yes", "No"] }).success).toBe(true);
  });
});
