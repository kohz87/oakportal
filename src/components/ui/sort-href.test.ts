import { describe, expect, it } from "vitest";
import { sortHref } from "./sort-href";
import { withSort } from "./with-sort";

describe("sortHref", () => {
  it("sorts a new column ascending and keeps the filters", () => {
    expect(sortHref("/companies?stage=active", "name", undefined)).toBe("/companies?stage=active&sort=name");
    expect(sortHref("/companies", "name", { key: "stage", dir: "desc" })).toBe("/companies?sort=name");
  });
  it("turns ascending into descending and descending back to the default order", () => {
    expect(sortHref("/companies", "name", { key: "name", dir: "asc" })).toBe("/companies?sort=name&dir=desc");
    expect(sortHref("/companies?q=kopi", "name", { key: "name", dir: "desc" })).toBe("/companies?q=kopi");
  });
  it("drops the page number", () => {
    expect(sortHref("/companies?page=3", "name", undefined)).toBe("/companies?sort=name");
  });
});

describe("withSort", () => {
  it("adds the sort to a link and leaves it alone without one", () => {
    expect(withSort("/companies?q=a", { key: "name", dir: "desc" })).toBe("/companies?q=a&sort=name&dir=desc");
    expect(withSort("/companies", { key: "name", dir: "asc" })).toBe("/companies?sort=name");
    expect(withSort("/companies", undefined)).toBe("/companies");
  });
});
