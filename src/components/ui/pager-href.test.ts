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
