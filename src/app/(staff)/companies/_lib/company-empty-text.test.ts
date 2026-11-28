import { describe, expect, it } from "vitest";
import { companyEmptyText } from "./company-empty-text";

describe("companyEmptyText", () => {
  it("says nothing matches the search, instead of reading like an empty install", () => {
    expect(companyEmptyText("zzzz")).toEqual({ text: "No company matches “zzzz”", hint: "Check the spelling, or clear the search to see every company." });
  });
  it("keeps the first-use text when nothing is searched", () => {
    expect(companyEmptyText("").text).toBe("No companies to show");
    expect(companyEmptyText("").hint).toContain("upload a BizFile");
  });
});

