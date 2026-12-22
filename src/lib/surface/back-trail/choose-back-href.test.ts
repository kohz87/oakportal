import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chooseBackHref } from "./choose-back-href";

const trail = [{ path: "/companies", query: "page=3&status=LIVE", scroll: 0 }, { path: "/companies/c1", query: "", scroll: 0 }];
const choose = (search: string) => chooseBackHref({ search, trail, path: "/companies/c1", fallback: "/fallback" });

describe("chooseBackHref", () => {
  it("returns the list as it was left", () => {
    expect(choose("?tab=services")).toBe("/companies?page=3&status=LIVE");
  });
  it("puts a ?back= address first", () => {
    expect(choose("?back=" + encodeURIComponent("/deadlines?view=table&overdue=1"))).toBe("/deadlines?view=table&overdue=1");
  });
  it.each(["https://evil.example", "//evil.example", "/\\evil", "/ok\n", "/companies/c1?tab=x"])("ignores ?back=%j", (back) => {
    expect(choose("?back=" + encodeURIComponent(back))).toBe("/companies?page=3&status=LIVE");
  });
  it("opens the parent page when nothing is remembered", () => {
    expect(chooseBackHref({ search: "", trail: [], path: "/companies/c1", fallback: "/companies" })).toBe("/companies");
  });
  it.each([
    ["/documents/esigning?tab=void&page=2", "/documents/esigning?tab=void&page=2#row-e1"],
    ["/documents/esigning", "/documents/esigning#row-e1"],
    ["/companies/c2?tab=activity", "/companies/c2?tab=activity"],
  ])("keeps the page's own address, with its row, when ?back=%j is the same place", (back, fallback) => {
    expect(chooseBackHref({ search: "?back=" + encodeURIComponent(back), trail, path: "/documents/esigning/e1", fallback })).toBe(fallback);
  });
  it("takes ?back= when the page's own address is another place", () => {
    const search = "?back=" + encodeURIComponent("/documents/esigning?page=3");
    expect(chooseBackHref({ search, trail, path: "/documents/esigning/e1", fallback: "/documents/esigning?page=2#row-e1" })).toBe("/documents/esigning?page=3");
  });
  it("only ever gives a path inside the portal", () => {
    fc.assert(
      fc.property(fc.string(), (back) => {
        const href = choose("?back=" + encodeURIComponent(back.toWellFormed()));
        expect(href.startsWith("/") && !href.startsWith("//")).toBe(true);
      }),
    );
  });
});
