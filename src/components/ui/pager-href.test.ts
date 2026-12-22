import { describe, expect, it } from "vitest";
import { pagerHref } from "./pager-href";

describe("pagerHref", () => {
  it("adds page to a plain path and drops it for page 1", () => {
    expect(pagerHref("/companies", 3)).toBe("/companies?page=3");
    expect(pagerHref("/companies", 1)).toBe("/companies");
  });
  it("keeps the filters and replaces an old page", () => {
    expect(pagerHref("/tasks?status=OPEN&page=2", 4)).toBe("/tasks?status=OPEN&page=4");
    expect(pagerHref("/tasks?q=kopi&page=2", 1)).toBe("/tasks?q=kopi");
  });
});

describe("pagerHref with another page name", () => {
  it("uses the given name and leaves the plain page alone", () => {
    expect(pagerHref("/communication?logPage=2&page=3", 4, "emailPage")).toBe("/communication?logPage=2&page=3&emailPage=4");
    expect(pagerHref("/communication?emailPage=2&logPage=3", 1, "emailPage")).toBe("/communication?logPage=3");
  });
});
