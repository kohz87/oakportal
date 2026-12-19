import { describe, expect, it } from "vitest";
import { envelopeFilterLabels } from "./envelope-filter-labels";

describe("envelopeFilterLabels", () => {
  it("names a tab but not All", () => {
    expect(envelopeFilterLabels({ tab: "all", company: "" })).toEqual([]);
    expect(envelopeFilterLabels({ tab: "wait", company: "" })).toEqual(["Tab: Waiting"]);
    expect(envelopeFilterLabels({ tab: "void", company: "" })).toEqual(["Tab: Voided or expired"]);
  });

  it("names the company text after the tab", () => {
    expect(envelopeFilterLabels({ tab: "all", company: "ZZ UX TEST" })).toEqual(["Company: ZZ UX TEST"]);
    expect(envelopeFilterLabels({ tab: "wait", company: "ZZ UX TEST" })).toEqual(["Tab: Waiting", "Company: ZZ UX TEST"]);
  });
});
