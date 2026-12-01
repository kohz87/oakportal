import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lockPageScroll } from "./lock-page-scroll";

describe("lockPageScroll", () => {
  const classes = new Set<string>();
  beforeEach(() => {
    classes.clear();
    vi.stubGlobal("document", { documentElement: { classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) } } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("stops the page scrolling while a panel is open and lets go when it closes", () => {
    const release = lockPageScroll();
    expect(classes.has("overlay-open")).toBe(true);
    release();
    expect(classes.has("overlay-open")).toBe(false);
  });
  it("keeps the page locked until the last of several panels closes", () => {
    const first = lockPageScroll();
    const second = lockPageScroll();
    first();
    expect(classes.has("overlay-open")).toBe(true);
    second();
    expect(classes.has("overlay-open")).toBe(false);
  });
  it("counts a panel's release once", () => {
    const first = lockPageScroll();
    const second = lockPageScroll();
    first();
    first();
    expect(classes.has("overlay-open")).toBe(true);
    second();
    expect(classes.has("overlay-open")).toBe(false);
  });
});
