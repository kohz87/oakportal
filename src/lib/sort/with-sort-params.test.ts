import { describe, expect, it } from "vitest";
import { withSortParams } from "./with-sort-params";

describe("withSortParams", () => {
  it("leaves the link alone with no sort", () => {
    expect(withSortParams("/money/fx?q=usd", undefined)).toBe("/money/fx?q=usd");
  });
  it("adds the key, and the direction only when descending", () => {
    expect(withSortParams("/money/fx", { key: "rate", dir: "asc" })).toBe("/money/fx?sort=rate");
    expect(withSortParams("/money/fx?q=usd", { key: "rate", dir: "desc" })).toBe("/money/fx?q=usd&sort=rate&dir=desc");
  });
  it("replaces an order already in the link", () => {
    expect(withSortParams("/x?sort=a&dir=desc", { key: "b", dir: "asc" })).toBe("/x?sort=b");
  });
});
