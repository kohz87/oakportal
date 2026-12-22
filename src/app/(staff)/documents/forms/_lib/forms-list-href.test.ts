import { describe, expect, it } from "vitest";
import { formsListHref } from "./forms-list-href";
import { pagerHref } from "@/components/ui/pager-href";

describe("formsListHref", () => {
  it("is the plain list with no filters", () => {
    expect(formsListHref("", "all", "updated")).toBe("/documents/forms");
  });
  it("keeps the search, status and sort so the next page stays in the same list", () => {
    expect(pagerHref(formsListHref("kyc", "published", "name"), 2)).toBe("/documents/forms?q=kyc&status=published&sort=name&page=2");
  });
});
