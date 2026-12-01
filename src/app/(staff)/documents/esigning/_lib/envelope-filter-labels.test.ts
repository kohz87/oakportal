import { describe, expect, it } from "vitest";
import { envelopeFilterLabels } from "./envelope-filter-labels";

describe("envelopeFilterLabels", () => {
  it("names a tab but not All", () => {
    expect(envelopeFilterLabels("all")).toEqual([]);
    expect(envelopeFilterLabels("wait")).toEqual(["Tab: Waiting"]);
    expect(envelopeFilterLabels("void")).toEqual(["Tab: Voided or expired"]);
  });
});
