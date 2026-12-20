import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertConditionOrder } from "./assert-condition-order";

describe("assertConditionOrder", () => {
  it("accepts a condition on an earlier question, and questions without a condition", () => {
    expect(() =>
      assertConditionOrder([
        { key: "hasDirectors", position: 1, condition: null },
        { key: "directorName", position: 2, condition: { fieldKey: "hasDirectors" } },
      ]),
    ).not.toThrow();
  });

  it("refuses a condition that points at a field that is not on the form", () => {
    expect(() =>
      assertConditionOrder([{ key: "directorName", position: 1, condition: { fieldKey: "missingKey" } }]),
    ).toThrow(ValidationError);
  });

  it("refuses a condition that points at a later field", () => {
    expect(() =>
      assertConditionOrder([
        { key: "directorName", position: 1, condition: { fieldKey: "hasDirectors" } },
        { key: "hasDirectors", position: 2, condition: null },
      ]),
    ).toThrow(ValidationError);
  });

  it("refuses a condition that points at the question itself", () => {
    expect(() =>
      assertConditionOrder([{ key: "loop", position: 1, condition: { fieldKey: "loop" } }]),
    ).toThrow(ValidationError);
  });

  it("names the offending question in the field errors", () => {
    try {
      assertConditionOrder([{ key: "directorName", position: 1, condition: { fieldKey: "missingKey" } }]);
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect(Object.keys((err as ValidationError).fieldErrors)).toEqual(["directorName"]);
    }
  });

  it("refuses a group rule that reads a later question (a group rule was never checked before)", () => {
    expect(() =>
      assertConditionOrder([
        { key: "a", position: 1, condition: { logic: "and", rules: [{ fieldKey: "b", operator: "not_empty" }] } },
        { key: "b", position: 2, condition: null },
      ]),
    ).toThrow(ValidationError);
  });
});
