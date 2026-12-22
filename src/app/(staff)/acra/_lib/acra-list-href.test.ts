import { describe, expect, it } from "vitest";
import { acraListHref } from "./acra-list-href";

describe("acraListHref", () => {
  it("is the plain list for page 1 with nothing set", () => {
    expect(acraListHref({ query: "", page: 1 })).toBe("/acra");
  });
  it("keeps search, order, page and the open row", () => {
    expect(acraListHref({ query: "made up", sort: { key: "uen", dir: "desc" }, page: 3, add: "T1Z" })).toBe("/acra?q=made+up&sort=uen&dir=desc&page=3&add=T1Z");
  });
  it("leaves out an ascending direction, which is the default", () => {
    expect(acraListHref({ query: "", sort: { key: "uen", dir: "asc" }, page: 1 })).toBe("/acra?sort=uen");
  });
});
