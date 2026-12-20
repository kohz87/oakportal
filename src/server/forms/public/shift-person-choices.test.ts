import { describe, expect, it } from "vitest";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { shiftPersonChoices } from "./shift-person-choices";
import type { PublicFormField } from "./public-form-view";

const f = (key: string, over: Record<string, unknown> = {}) => ({ key, type: "SHORT_TEXT", inputType: null, options: [], validation: {}, isReadOnly: false, ...over }) as unknown as PublicFormField;
const fields = [
  f("dirs", { type: "PAGE_BREAK", inputType: "repeat_start" }),
  f("name"),
  f("dirs_end", { type: "PAGE_BREAK", inputType: "repeat_end" }),
  f("signer", { type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "name" } }),
  f("other", { type: "DROPDOWN" }),
];
const section = readRepeatSections(fields)[0]!;

describe("shiftPersonChoices", () => {
  it("moves a later person up by one", () => {
    expect(shiftPersonChoices({ signer: "new-person:2" }, section, 0, fields).signer).toBe("new-person:1");
  });
  it("clears the choice when that person was the one removed", () => {
    expect(shiftPersonChoices({ signer: "new-person:1" }, section, 1, fields).signer).toBe("");
  });
  it("leaves an earlier person, other values and other dropdowns alone", () => {
    const out = shiftPersonChoices({ signer: "new-person:0", other: "new-person:3" }, section, 1, fields);
    expect(out).toEqual({ signer: "new-person:0", other: "new-person:3" });
  });
  it("moves the choices of a dropdown inside the section too, one per entry", () => {
    const inside = [fields[0]!, fields[1]!, f("buddy", { type: "DROPDOWN", validation: { optionsFromRepeatFieldKey: "name" } }), fields[2]!];
    const out = shiftPersonChoices({ buddy: ["new-person:1", "", "new-person:0", "new-person:2"] }, readRepeatSections(inside)[0]!, 0, inside);
    expect(out.buddy).toEqual(["new-person:0", "", "", "new-person:1"]);
  });
  it("clears every choice of the section's people when the removed place is not known", () => {
    expect(shiftPersonChoices({ signer: "new-person:2" }, section, null, fields).signer).toBe("");
  });
});
