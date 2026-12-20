import { describe, expect, it } from "vitest";
import type { PublicFormField } from "../public-form-view";
import { findActiveStops } from "./find-active-stops";

function field(key: string, type: string, stops: boolean): PublicFormField {
  return {
    id: key, key, type, label: key, helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
    isIdNumber: false, condition: null, options: [], validation: stops ? ({ infoStopsProgress: true } as never) : undefined,
  };
}
const NONE = new Set<string>();

describe("findActiveStops", () => {
  it("lists a visible stop block", () => {
    expect(findActiveStops([field("stop", "PARAGRAPH", true)], NONE).map((f) => f.key)).toEqual(["stop"]);
  });
  it("leaves out a stop block its rule hides", () => {
    expect(findActiveStops([field("stop", "PARAGRAPH", true)], new Set(["stop"]))).toEqual([]);
  });
  it("never lists an HTML block, even with the flag", () => {
    expect(findActiveStops([field("html", "HTML", true)], NONE)).toEqual([]);
  });
  it("lists two stops in form order", () => {
    const found = findActiveStops([field("a", "PARAGRAPH", true), field("b", "PARAGRAPH", false), field("c", "PARAGRAPH", true)], NONE);
    expect(found.map((f) => f.key)).toEqual(["a", "c"]);
  });
  it("ignores a stop whose key is in the hidden set", () => {
    expect(findActiveStops([field("a", "PARAGRAPH", true)], new Set(["a"]))).toHaveLength(0);
  });
});
