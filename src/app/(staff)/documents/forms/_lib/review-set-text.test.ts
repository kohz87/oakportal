import { describe, expect, it } from "vitest";
import { reviewSetText } from "./review-set-text";

describe("reviewSetText", () => {
  it("says nothing for New", () => {
    expect(reviewSetText({ status: "new", at: null, byId: null }, null)).toBeNull();
  });

  it("says an imported state was set in Oakcloud", () => {
    expect(reviewSetText({ status: "reviewed", at: null, byId: null }, null)).toBe("Set in Oakcloud");
  });

  it("names who and when, day first in Singapore time", () => {
    const text = reviewSetText({ status: "needs_follow_up", at: "2026-12-19T16:30:00.000Z", byId: "u1" }, "Mei Ling Tan");
    expect(text).toContain("Set by Mei Ling Tan");
    expect(text).toContain("20 Dec 2026");
  });

  it("gives the time alone when the person is not known", () => {
    expect(reviewSetText({ status: "archived", at: "2026-12-19T16:30:00.000Z", byId: null }, null)).toMatch(/^Set 20 Dec 2026/);
  });
});
