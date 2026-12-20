import { describe, expect, it } from "vitest";
import { answerCellText } from "./answer-cell-text";

const person = { key: "who", type: "DROPDOWN", options: null, validation: { optionsFromRepeatFieldKey: "person_name" } } as never;
const answers = { person_name: ["Ann", "Bo"] };

describe("answerCellText", () => {
  it("names a dropdown fed from a repeating section, never its stored id", () => {
    expect(answerCellText(person, "new-person:1", [], new Map(), 2000, answers)).toBe("Bo");
  });
  it("names each entry of a dropdown inside a section", () => {
    expect(answerCellText(person, ["new-person:0", "new-person:1"], [], new Map(), 2000, answers)).toBe("1. Ann\n2. Bo");
  });
  it("shows a drawn signature as Signed and the arrays of rows of a list question as lines", () => {
    expect(answerCellText({ key: "s", type: "SIGNATURE", options: null }, "data:image/png;base64,iVBORw0KGgo=", [], new Map())).toBe("Signed");
    expect(answerCellText({ key: "l", type: "LONG_TEXT", options: null }, [[{ fullName: "Bo Li" }]], [], new Map())).toBe("Full name: Bo Li");
  });
});
