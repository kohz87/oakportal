import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { previousHref } from "./previous-href";
import type { TrailEntry } from "./types";

const entry = (path: string, query = ""): TrailEntry => ({ path, query, scroll: 0 });

describe("previousHref", () => {
  it("returns the address before the current page, with its query", () => {
    const trail = [entry("/companies", "page=3&status=LIVE"), entry("/companies/[id]"), entry("/companies/[id]/audit")];
    expect(previousHref(trail, "/companies/[id]/audit")).toBe("/companies/[id]");
    expect(previousHref(trail, "/companies/[id]")).toBe("/companies?page=3&status=LIVE");
  });

  it("skips form pages", () => {
    const trail = [entry("/companies", "page=2"), entry("/companies/[id]"), entry("/companies/[id]/edit")];
    expect(previousHref(trail, "/companies/[id]/edit")).toBe("/companies/[id]");
    expect(previousHref([entry("/companies"), entry("/companies/new")], "/companies/[id]")).toBe("/companies");
  });

  it("uses the last entry when the current page is not in the trail", () => {
    expect(previousHref([entry("/companies"), entry("/contacts")], "/tasks/[id]")).toBe("/contacts");
  });

  it("returns null for an empty trail, or when only form pages are left", () => {
    expect(previousHref([], "/companies")).toBeNull();
    expect(previousHref([entry("/companies/new")], "/companies/[id]")).toBeNull();
  });

  it("refuses an address that is not a same-site path", () => {
    expect(previousHref([entry("//evil.example")], "/x")).toBeNull();
    expect(previousHref([entry("/ok", "a=\\b")], "/x")).toBeNull();
  });

  it("never returns the current path, and only same-site paths, for any trail", () => {
    const pathArb = fc.constantFrom("/a", "/b", "/a/new", "/b/[id]", "//bad", "/c\\d");
    const trailArb = fc.array(fc.record({ path: pathArb, query: fc.constantFrom("", "x=1"), scroll: fc.nat() }), { maxLength: 20 });
    fc.assert(
      fc.property(trailArb, pathArb, (trail, current) => {
        const href = previousHref(trail, current);
        if (href === null) return;
        expect(href.startsWith("/")).toBe(true);
        expect(href.startsWith("//")).toBe(false);
        expect(href.split("?")[0]).not.toBe(current);
      }),
    );
  });
});
