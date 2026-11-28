import { describe, expect, it } from "vitest";
import type { ActionState } from "./action-result";
import { failedFieldKeys } from "./failed-field-keys";
import { formSummaryLines } from "./form-summary-lines";
import { formSummaryText } from "./form-summary-text";

const fail = (error: string, fieldErrors: Record<string, string[]> = {}): ActionState => ({ ok: false, error, fieldErrors });

describe("formSummaryLines", () => {
  it("is empty for no result, a success, or a failure with nothing to say", () => {
    expect(formSummaryLines(null, [])).toEqual([]);
    expect(formSummaryLines({ ok: true }, [])).toEqual([]);
    expect(formSummaryLines(fail("", {}), [])).toEqual([]);
  });
  it("one wrong field the form does not render shows its message once", () => {
    const state = fail("Too long: keep it under 41 characters.", { shareClass: ["Too long: keep it under 41 characters."] });
    expect(formSummaryLines(state, ["name", "idNumber"])).toEqual(["Too long: keep it under 41 characters."]);
    expect(formSummaryLines(state, [])).toEqual(["Too long: keep it under 41 characters."]);
  });
  it("one wrong field the form renders inline is not repeated", () => {
    const state = fail("Enter a name.", { name: ["Enter a name."] });
    expect(formSummaryLines(state, ["name"])).toEqual([]);
  });
  it("two wrong fields, both rendered: only the count", () => {
    const state = fail("2 fields need attention", { name: ["Enter a name."], email: ["Enter a valid email address."] });
    expect(formSummaryLines(state, ["name", "email"])).toEqual(["2 fields need attention"]);
  });
  it("two wrong fields, one rendered: the count and the message of the other", () => {
    const state = fail("2 fields need attention", { name: ["Enter a name."], shareClass: ["Too long: keep it under 41 characters."] });
    expect(formSummaryLines(state, ["name"])).toEqual(["2 fields need attention", "Too long: keep it under 41 characters."]);
  });
  it("two wrong fields, none rendered: the count and both messages", () => {
    const state = fail("2 fields need attention", { name: ["Enter a name."], email: ["Enter a valid email address."] });
    expect(formSummaryLines(state, [])).toEqual(["2 fields need attention", "Enter a name.", "Enter a valid email address."]);
  });
  it("a field with two messages shows both, once each", () => {
    const state = fail("Enter a name.", { name: ["Enter a name.", "Use letters only."] });
    expect(formSummaryLines(state, [])).toEqual(["Enter a name.", "Use letters only."]);
  });
  it("two fields with the same message list it once under the count", () => {
    const state = fail("2 fields need attention", { a: ["Enter a date."], b: ["Enter a date."] });
    expect(formSummaryLines(state, [])).toEqual(["2 fields need attention", "Enter a date."]);
  });
  it("a non-field error shows as it is", () => {
    expect(formSummaryLines(fail("Company not found."), ["name"])).toEqual(["Company not found."]);
  });
  it("a non-field error repeated by an unshown field is said once", () => {
    const state = fail("Enter an amount such as 220.00", { amount: ["Enter an amount such as 220.00"] });
    expect(formSummaryLines(state, [])).toEqual(["Enter an amount such as 220.00"]);
  });
  it("drops a literal generic line when field messages exist", () => {
    expect(formSummaryLines(fail("Some fields are invalid", { name: ["Enter a name."] }), ["name"])).toEqual([]);
    expect(formSummaryLines(fail("Some fields are invalid", { name: ["Enter a name."] }), [])).toEqual(["Enter a name."]);
    expect(formSummaryLines(fail("Some fields are invalid"), [])).toEqual(["Some fields are invalid"]);
  });
});

describe("formSummaryText and failedFieldKeys", () => {
  it("joins the count with the unshown messages", () => {
    const state = fail("2 fields need attention", { name: ["Enter a name."], email: ["Enter a valid email address."] });
    expect(formSummaryText(state, ["name"])).toBe("2 fields need attention: Enter a valid email address.");
    expect(formSummaryText(state, failedFieldKeys(state))).toBe("2 fields need attention");
    expect(formSummaryText(null, [])).toBe("");
  });
});
