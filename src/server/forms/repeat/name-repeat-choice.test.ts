import { describe, expect, it } from "vitest";
import { nameRepeatChoice } from "./name-repeat-choice";

const validation = { optionsFromRepeatFieldKey: "person_name", optionsFromRepeatFieldIdKey: "person_id" };
const answers = { person_name: ["Ann", "Bo"], person_id: ["p-1", ""] };

describe("nameRepeatChoice", () => {
  it("names one stored id", () => {
    expect(nameRepeatChoice(validation, "p-1", answers)).toBe("Ann");
    expect(nameRepeatChoice(validation, "new-person:1", answers)).toBe("Bo");
  });
  it("names each slot of a list kept one slot per entry, and keeps what it cannot name", () => {
    expect(nameRepeatChoice(validation, ["new-person:1", "other", null], answers)).toEqual(["Bo", "other", null]);
  });
  it("leaves a dropdown that is not fed from a section alone", () => {
    expect(nameRepeatChoice({}, "new-person:1", answers)).toBe("new-person:1");
  });
});
