import { describe, expect, it } from "vitest";
import { holdInert } from "./hold-inert";

// A stand-in for an element: only the inert attribute matters here.
function fakeElement(inert: string | null = null) {
  const attrs = new Map<string, string>();
  if (inert !== null) attrs.set("inert", inert);
  return {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attrs.set(name, value),
    removeAttribute: (name: string) => void attrs.delete(name),
  };
}

describe("holdInert", () => {
  it("makes the elements inert and lets go again", () => {
    const nav = fakeElement();
    const release = holdInert([nav]);
    expect(nav.getAttribute("inert")).toBe("");
    release();
    expect(nav.getAttribute("inert")).toBeNull();
  });

  it("keeps the left menu usable when two panels close in the order they opened", () => {
    const nav = fakeElement();
    const first = holdInert([nav]);
    const second = holdInert([nav]);
    first();
    expect(nav.getAttribute("inert")).toBe("");
    second();
    expect(nav.getAttribute("inert")).toBeNull();
  });

  it("keeps the left menu usable when two panels close in the opposite order", () => {
    const nav = fakeElement();
    const first = holdInert([nav]);
    const second = holdInert([nav]);
    second();
    first();
    expect(nav.getAttribute("inert")).toBeNull();
  });

  it("gives back an inert attribute the element had before", () => {
    const main = fakeElement("");
    holdInert([main])();
    expect(main.getAttribute("inert")).toBe("");
  });

  it("ignores a second release of the same hold", () => {
    const nav = fakeElement();
    const first = holdInert([nav]);
    const second = holdInert([nav]);
    first();
    first();
    expect(nav.getAttribute("inert")).toBe("");
    second();
    expect(nav.getAttribute("inert")).toBeNull();
  });
});
