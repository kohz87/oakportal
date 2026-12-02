import { describe, expect, it } from "vitest";
import { isSlowRun } from "./is-slow-run";

const base = { running: true, lastProgressAt: 1000, limitMs: 60_000 };

describe("isSlowRun", () => {
  it("is false before the limit and true at it", () => {
    expect(isSlowRun({ ...base, now: 1000 + 59_999 })).toBe(false);
    expect(isSlowRun({ ...base, now: 1000 + 60_000 })).toBe(true);
  });
  it("counts from the last progress, so a long batch that keeps moving is not slow", () => {
    expect(isSlowRun({ ...base, lastProgressAt: 100_000, now: 100_000 + 30_000 })).toBe(false);
  });
  it("is never slow when nothing is running", () => {
    expect(isSlowRun({ ...base, running: false, now: 10_000_000 })).toBe(false);
  });
});
