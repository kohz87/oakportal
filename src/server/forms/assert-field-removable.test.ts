// A question another question's rule reads cannot be removed; the refusal names the questions that still use it.
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertFieldRemovable } from "@/server/forms/assert-field-removable";

const removed = { key: "declare" };

describe("assertFieldRemovable", () => {
  it("refuses while a simple rule uses the question", () => {
    const others = [{ key: "details", label: "Details", condition: { fieldKey: "declare", equals: "No" } }];
    expect(() => assertFieldRemovable(removed, others)).toThrow(ValidationError);
    expect(() => assertFieldRemovable(removed, others)).toThrow(
      "Remove or change the show or hide rule on Details first; it uses this question.",
    );
  });

  it("refuses while a nested rule uses the question", () => {
    const others = [
      {
        key: "details",
        label: "Details",
        condition: { logic: "or", rules: [{ fieldKey: "other", operator: "is_empty" }, { fieldKey: "declare", operator: "equals", value: "No" }] },
      },
    ];
    expect(() => assertFieldRemovable(removed, others)).toThrow("Remove or change the show or hide rule on Details first; it uses this question.");
  });

  it("names up to three questions and says how many more", () => {
    const others = [1, 2, 3, 4].map((n) => ({ key: "q" + n, label: "Q" + n, condition: { fieldKey: "declare", equals: "No" } }));
    expect(() => assertFieldRemovable(removed, others)).toThrow(
      "Remove or change the show or hide rule on Q1, Q2, Q3 and 1 more first; they use this question.",
    );
  });

  it("allows removal when no rule uses the question", () => {
    const others = [
      { key: "details", label: "Details", condition: { fieldKey: "country", equals: "SG" } },
      { key: "plain", label: "Plain", condition: null },
    ];
    expect(() => assertFieldRemovable(removed, others)).not.toThrow();
  });
});
