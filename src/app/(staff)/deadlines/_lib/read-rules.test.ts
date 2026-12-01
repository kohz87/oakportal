import { describe, expect, it } from "vitest";
import { deadlineHref } from "./deadline-href";
import { readRules } from "./read-rules";

describe("filing rules in the address", () => {
  it("reads readable words and older rule codes", () => {
    expect(readRules("eci,form-c")).toEqual(["SG_ECI", "SG_FORM_C"]);
    expect(readRules("SG_AGM_DUE")).toEqual(["SG_AGM_DUE"]);
    expect(readRules("nonsense")).toBeUndefined();
  });
  it("writes readable words", () => {
    const href = deadlineHref({ rules: ["SG_ANNUAL_RETURN", "SG_ECI"], page: 1 } as Parameters<typeof deadlineHref>[0]);
    expect(href).toContain("rules=annual-return%2Ceci");
  });
});
