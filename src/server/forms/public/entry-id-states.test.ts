import { describe, expect, it } from "vitest";
import { entryIdStates } from "./entry-id-states";
import type { PublicFormField } from "./public-form-view";

const field = (key: string, extra: Partial<PublicFormField> = {}): PublicFormField => ({
  id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra,
});

describe("entryIdStates", () => {
  const fields = [field("rep", { type: "PAGE_BREAK", inputType: "repeat_start" }), field("name"), field("nric", { isIdNumber: true }), field("rep_end", { type: "PAGE_BREAK", inputType: "repeat_end" }), field("own_nric", { isIdNumber: true })];

  it("tells, for each entry of a section's ID question, whether the draft holds one, cleared one, or none", () => {
    const answers = { name: ["A", "B", "C"], nric: [{ masked: "S••••567D", encrypted: "v1:x" }, { masked: "no", cleared: true }, ""] };
    expect(entryIdStates(fields, answers)).toEqual({ nric: ["stored", "cleared", "none"] });
  });

  it("leaves out an ID question outside any section, and gives no entries when nothing is saved", () => {
    expect(entryIdStates(fields, {})).toEqual({ nric: [] });
    expect(entryIdStates(fields, {})).not.toHaveProperty("own_nric");
  });
});
