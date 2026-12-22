import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { RulesKeptNote } from "./RulesKeptNote";

describe("RulesKeptNote", () => {
  it("lists a formula and an offset that depends on another answer", () => {
    const rules = readFieldValidation({
      minFormula: "[a] * 2",
      minDateOffsetDaysWhen: { fieldKey: "trip", equals: "return", offsetDays: 7 },
    });
    const out = renderToStaticMarkup(<RulesKeptNote rules={rules} />);
    expect(out).toContain("Formula bounds (not checked on the form)");
    expect(out).toContain("A date offset that depends on another answer");
  });

  it("shows nothing when nothing is kept", () => {
    expect(renderToStaticMarkup(<RulesKeptNote rules={readFieldValidation({})} />)).toBe("");
  });

  it("says nothing about a file name, which the tab now edits", () => {
    expect(renderToStaticMarkup(<RulesKeptNote rules={readFieldValidation({ uploadFileNameTemplate: "[name] card" })} />)).toBe("");
  });
});
