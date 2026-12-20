import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { leaveOffPageHidden } from "./leave-off-page-hidden";

function field(key: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return { id: key, key, type: "SHORT_TEXT", label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options: [], ...extra };
}
const rule = { condition: { fieldKey: "ask", operator: "equals", value: "yes" } } as Partial<PublicFormField>;

describe("leaveOffPageHidden", () => {
  it("keeps everything when nothing is hidden", () => {
    expect(leaveOffPageHidden([field("a"), field("b")], new Set()).map((f) => f.key)).toEqual(["a", "b"]);
  });

  it("leaves off a question hidden by an answer on another page, but keeps one whose rule reads this page", () => {
    const fields = [field("a"), field("b", rule), field("c", { condition: { fieldKey: "a", operator: "equals", value: "x" } })];
    expect(leaveOffPageHidden(fields, new Set(["b", "c"])).map((f) => f.key)).toEqual(["a", "c"]);
  });

  it("leaves off a whole repeating section whose start is hidden by an earlier page, up to its end", () => {
    const fields = [field("a"), field("rs", { ...rule, inputType: "repeat_start" }), field("in1"), field("in2"), field("re", { inputType: "repeat_end" }), field("z")];
    expect(leaveOffPageHidden(fields, new Set(["rs"])).map((f) => f.key)).toEqual(["a", "z"]);
  });
});
