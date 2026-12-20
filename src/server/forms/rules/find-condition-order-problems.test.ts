import { describe, expect, it } from "vitest";
import { findConditionOrderProblems } from "./find-condition-order-problems";

const above = { key: "hasDirectors", position: 1, condition: null };

describe("findConditionOrderProblems", () => {
  it("accepts a simple rule on a question above", () => {
    expect(findConditionOrderProblems([above, { key: "name", position: 2, condition: { fieldKey: "hasDirectors", equals: "Yes" } }])).toEqual({});
  });

  it("reports a group rule that points at a question below", () => {
    const fields = [
      { key: "name", position: 1, condition: { logic: "and", rules: [{ fieldKey: "later", operator: "is_empty" }] } },
      { key: "later", position: 2, condition: null },
    ];
    expect(findConditionOrderProblems(fields)).toEqual({ name: "The condition must point at a question above this one." });
  });

  it("reports a key that is not on the form inside a nested group", () => {
    const fields = [
      above,
      { key: "name", position: 2, condition: { logic: "or", rules: [{ logic: "and", rules: [{ fieldKey: "missing", equals: "x" }] }] } },
    ];
    expect(findConditionOrderProblems(fields)).toEqual({ name: "The condition points at a question that is not on this form." });
  });

  it("reports a rule that reads its own question", () => {
    const fields = [{ key: "name", position: 1, condition: { fieldKey: "name", equals: "x" } }];
    expect(findConditionOrderProblems(fields)).toEqual({ name: "The condition must point at a question above this one." });
  });

  it("returns nothing when no question has a rule", () => {
    expect(findConditionOrderProblems([above, { key: "name", position: 2, condition: null }])).toEqual({});
  });

  it("reports a group rule with a later key (regression: the old simple-rule reader saw nothing)", () => {
    const fields = [
      above,
      { key: "name", position: 2, condition: { logic: "and", rules: [{ fieldKey: "hasDirectors", operator: "equals", value: "Yes" }, { fieldKey: "later", operator: "not_empty" }] } },
      { key: "later", position: 3, condition: null },
    ];
    expect(findConditionOrderProblems(fields)).toEqual({ name: "The condition must point at a question above this one." });
  });
});
