import { describe, expect, it } from "vitest";
import { companyEditShownKeys } from "./company-edit-shown-keys";

describe("companyEditShownKeys", () => {
  it("returns a key the edit form shows beside its input", () => {
    expect(companyEditShownKeys({ firstFinancialYear: ["Enter the year."] })).toEqual(["firstFinancialYear"]);
  });

  it("leaves out a key the form does not show, so it stays in the summary", () => {
    expect(companyEditShownKeys({ somethingElse: ["Not shown."] })).toEqual([]);
  });

  it("handles no errors", () => {
    expect(companyEditShownKeys(undefined)).toEqual([]);
  });
});
