import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { arrive } from "./arrive";
import { chooseBackHref } from "./choose-back-href";
import type { BackMarker, TrailEntry } from "./types";

const entry = (path: string, query = "", scroll = 0): TrailEntry => ({ path, query, scroll });

// Opens `href` the way the shell does, with the marker a Back click would have left.
function open(trail: TrailEntry[], href: string, marker: BackMarker | null = null): TrailEntry[] {
  const [path = "", query = ""] = href.split("?");
  return arrive(trail, { path, query }, marker).trail;
}

function back(trail: TrailEntry[], fallback: string): { trail: TrailEntry[]; href: string } {
  const from = trail[trail.length - 1]!.path;
  const href = chooseBackHref({ search: "", trail, path: from, fallback });
  return { trail: open(trail, href, { from, href }), href };
}

describe("arrive", () => {
  it("does not bounce between a page opened from a bookmark and its parent", () => {
    let step = back(open([], "/companies/c1/audit"), "/companies/c1");
    expect(step.href).toBe("/companies/c1");
    step = back(step.trail, "/companies");
    expect(step.href).toBe("/companies");
  });

  // The preview's own "back" link is a plain link, so the builder comes after the preview in the trail.
  it("does not send the builder back to the preview that was opened from it", () => {
    let trail: TrailEntry[] = [];
    for (const href of ["/forms", "/forms/f1", "/forms/f1/builder", "/preview/form/f1?back=%2Fforms%2Ff1%2Fbuilder", "/forms/f1/builder"]) trail = open(trail, href);
    expect(back(trail, "/forms").href).toBe("/forms/f1");
  });

  it("gives back the scroll only when Back led there", () => {
    const trail = [entry("/companies", "page=3", 700), entry("/companies/c1")];
    const visit = { path: "/companies", query: "page=3" };
    expect(arrive(trail, visit, { from: "/companies/c1", href: "/companies?page=3" }).scroll).toBe(700);
    expect(arrive(trail, visit, null).scroll).toBe(0);
  });

  it("ignores a marker left by a Back click that was cancelled", () => {
    const trail = [entry("/companies", "", 300), entry("/companies/c1"), entry("/companies/c1/edit")];
    const result = arrive(trail, { path: "/contacts", query: "" }, { from: "/companies/c1/edit", href: "/companies/c1" });
    expect(result.scroll).toBe(0);
    expect(result.trail.map((e) => e.path)).toEqual(["/companies", "/companies/c1", "/contacts"]);
  });

  it("always reaches the parent fallback by pressing Back enough times, whatever was visited", () => {
    const paths = fc.constantFrom("/a", "/a/1", "/a/1/audit", "/a/1/edit", "/b", "/b/new");
    fc.assert(
      fc.property(fc.array(paths, { minLength: 1, maxLength: 15 }), (visits) => {
        let trail: TrailEntry[] = [];
        for (const path of visits) trail = open(trail, path);
        const seen = new Set<string>();
        for (let i = 0; i < 25; i++) {
          const step = back(trail, "/home");
          if (step.href === "/home") return;
          expect(seen.has(step.href)).toBe(false);
          seen.add(step.href);
          trail = step.trail;
        }
        expect.unreachable("Back never got out");
      }),
    );
  });
});
