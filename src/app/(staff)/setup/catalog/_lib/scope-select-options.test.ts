import { describe, expect, it } from "vitest";
import { scopeLabel } from "./scope-label";
import { scopeSelectOptions } from "./scope-select-options";

const live = { id: "p1", name: "sow-annual-return", displayName: "Annual return scope", archived: false };
const old = { id: "p2", name: "sow-old", displayName: null, archived: true };
const other = { id: "p3", name: "sow-other", displayName: "Other", archived: true };

describe("scopeSelectOptions", () => {
  it("lists live partials only when the variant has no archived one", () => {
    expect(scopeSelectOptions([live, old], null)).toEqual([{ value: "p1", label: "Annual return scope" }]);
  });
  it("keeps this variant's archived partial, marked archived, and hides other archived ones", () => {
    expect(scopeSelectOptions([live, old, other], "p2")).toEqual([
      { value: "p1", label: "Annual return scope" },
      { value: "p2", label: "sow-old (archived)" },
    ]);
  });
  it("labels an archived partial", () => {
    expect(scopeLabel(old)).toBe("sow-old (archived)");
  });
});
