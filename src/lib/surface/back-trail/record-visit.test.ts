import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isFormPage } from "./is-form-page";
import { recordVisit } from "./record-visit";
import type { TrailEntry } from "./types";

const entry = (path: string, query = "", scroll = 0): TrailEntry => ({ path, query, scroll });

describe("recordVisit", () => {
  it("appends a new address", () => {
    expect(recordVisit([entry("/companies")], entry("/companies/[id]"))).toEqual([entry("/companies"), entry("/companies/[id]")]);
  });

  it("drops a form page left on top, so Back after saving does not return to the form", () => {
    const trail = [entry("/companies", "page=3&status=LIVE"), entry("/companies/new")];
    expect(recordVisit(trail, entry("/companies/[id]"))).toEqual([entry("/companies", "page=3&status=LIVE"), entry("/companies/[id]")]);
  });

  it("cuts back to an address already in the trail and replaces its query", () => {
    const trail = [entry("/companies", "page=1"), entry("/companies/[id]"), entry("/companies/[id]/audit")];
    expect(recordVisit(trail, entry("/companies", "page=3&status=LIVE"))).toEqual([entry("/companies", "page=3&status=LIVE")]);
  });

  it("keeps only the last 20 addresses", () => {
    let trail: TrailEntry[] = [];
    for (let i = 0; i < 30; i++) trail = recordVisit(trail, entry(`/page-${i}`));
    expect(trail).toHaveLength(20);
    expect(trail[0]?.path).toBe("/page-10");
    expect(trail[19]?.path).toBe("/page-29");
  });

  it("never leaves two entries with the same path, and never keeps a form page on top after a non-form visit", () => {
    const pathArb = fc.constantFrom("/a", "/b", "/c", "/a/new", "/b/edit", "/c/[id]");
    const visitArb = fc.record({ path: pathArb, query: fc.constantFrom("", "x=1"), scroll: fc.nat({ max: 5000 }) });
    fc.assert(
      fc.property(fc.array(visitArb, { maxLength: 40 }), (visits) => {
        let trail: TrailEntry[] = [];
        for (const visit of visits) trail = recordVisit(trail, visit);
        expect(trail.length).toBeLessThanOrEqual(20);
        expect(new Set(trail.map((e) => e.path)).size).toBe(trail.length);
        const last = visits[visits.length - 1];
        if (last && !isFormPage(last.path)) expect(trail[trail.length - 1]?.path).toBe(last.path);
      }),
    );
  });
});
