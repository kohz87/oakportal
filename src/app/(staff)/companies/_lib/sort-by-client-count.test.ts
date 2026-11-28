import { describe, expect, it } from "vitest";
import { sortByClientCount } from "./sort-by-client-count";

describe("sortByClientCount", () => {
  it("puts the most clients first, then sorts by name", () => {
    const rows = [{ n: "Mei Ling Tan", c: 2 }, { n: "Arun Nair", c: 2 }, { n: "Zed Lim", c: 5 }];
    expect(sortByClientCount(rows, (r) => r.c, (r) => r.n).map((r) => r.n)).toEqual(["Zed Lim", "Arun Nair", "Mei Ling Tan"]);
  });
});
