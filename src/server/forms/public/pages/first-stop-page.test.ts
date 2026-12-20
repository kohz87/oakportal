import { describe, expect, it } from "vitest";
import type { PublicFormField } from "../public-form-view";
import type { FormPage } from "./plan-form-pages";
import { firstStopPage } from "./first-stop-page";

function field(key: string, stops = false): PublicFormField {
  return {
    id: key, key, type: "PARAGRAPH", label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
    isIdNumber: false, condition: null, options: [], validation: stops ? ({ infoStopsProgress: true } as never) : undefined,
  };
}
function page(key: string | null, fields: PublicFormField[], visible = true): FormPage {
  return { key, title: null, fields, visible };
}
const NONE = new Set<string>();

describe("firstStopPage", () => {
  it("is -1 with no stop", () => {
    expect(firstStopPage([page(null, [field("a")]), page("p2", [field("b")])], NONE)).toBe(-1);
  });
  it("is the index of the page with the stop", () => {
    expect(firstStopPage([page(null, [field("a")]), page("p2", [field("s", true)])], NONE)).toBe(1);
  });
  it("skips a page hidden by its rules", () => {
    expect(firstStopPage([page(null, [field("a")]), page("p2", [field("s", true)], false)], NONE)).toBe(-1);
  });
  it("returns the first of two stop pages", () => {
    expect(firstStopPage([page(null, [field("a")]), page("p2", [field("s", true)]), page("p3", [field("t", true)])], NONE)).toBe(1);
  });
});
