import { describe, expect, it } from "vitest";
import { sameStoredChoices } from "./same-stored-choices";

describe("sameStoredChoices", () => {
  it("a plain text and the same choice written as an object are the same choice", () => {
    expect(sameStoredChoices(["Alpha"], [{ value: "Alpha", label: "Alpha" }])).toBe(true);
  });

  it("a different wording, flag or order is a change", () => {
    expect(sameStoredChoices(["Alpha"], ["Beta"])).toBe(false);
    expect(sameStoredChoices(["Alpha"], [{ value: "Alpha", label: "Alpha", allowTextInput: true }])).toBe(false);
    expect(sameStoredChoices(["A", "B"], ["B", "A"])).toBe(false);
  });
});
