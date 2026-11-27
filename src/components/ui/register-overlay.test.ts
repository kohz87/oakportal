import { describe, expect, it } from "vitest";
import { registerOverlay } from "./register-overlay";

describe("registerOverlay", () => {
  it("only the most recently opened overlay is on top, and the one below takes over when it closes", () => {
    const outer = registerOverlay();
    const inner = registerOverlay();
    expect(inner.isTop()).toBe(true);
    expect(outer.isTop()).toBe(false);
    inner.release();
    expect(outer.isTop()).toBe(true);
    outer.release();
  });

  it("release is safe to call twice", () => {
    const only = registerOverlay();
    only.release();
    only.release();
    const next = registerOverlay();
    expect(next.isTop()).toBe(true);
    next.release();
  });
});
