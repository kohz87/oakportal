import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { assertConditionOrderNotWorse } from "./assert-condition-order-not-worse";

const groupOn = (fieldKey: string) => ({ logic: "and", rules: [{ fieldKey, operator: "not_empty" }] });

describe("assertConditionOrderNotWorse", () => {
  it("allows a reorder that changes nothing about a form already out of order", () => {
    const before = [
      { key: "a", position: 1, condition: groupOn("missing") },
      { key: "b", position: 2, condition: null },
      { key: "c", position: 3, condition: null },
    ];
    const after = [
      { key: "b", position: 1, condition: null },
      { key: "a", position: 2, condition: groupOn("missing") },
      { key: "c", position: 3, condition: null },
    ];
    expect(() => assertConditionOrderNotWorse(before, after)).not.toThrow();
  });

  it("refuses a move that newly breaks a group rule, and names the question", () => {
    const before = [
      { key: "hasDirectors", position: 1, condition: null },
      { key: "name", position: 2, condition: groupOn("hasDirectors") },
    ];
    const after = [
      { key: "name", position: 1, condition: groupOn("hasDirectors") },
      { key: "hasDirectors", position: 2, condition: null },
    ];
    let caught: unknown = null;
    try {
      assertConditionOrderNotWorse(before, after);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as ValidationError).message).toBe("A condition points at the wrong question.");
    expect((caught as ValidationError).fieldErrors).toEqual({ name: ["The condition must point at a question above this one."] });
  });

  it("allows a move that fixes one problem", () => {
    const before = [
      { key: "name", position: 1, condition: groupOn("hasDirectors") },
      { key: "hasDirectors", position: 2, condition: null },
    ];
    const after = [
      { key: "hasDirectors", position: 1, condition: null },
      { key: "name", position: 2, condition: groupOn("hasDirectors") },
    ];
    expect(() => assertConditionOrderNotWorse(before, after)).not.toThrow();
  });
});
