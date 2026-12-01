import { describe, expect, it } from "vitest";
import { formatUpdatedAgo } from "./format-updated-ago";

describe("formatUpdatedAgo", () => {
  it("is always the plain date with the year", () => {
    expect(formatUpdatedAgo(new Date("2026-11-27T01:00:00Z"))).toBe("27 Nov 2026");
    expect(formatUpdatedAgo(new Date("2026-09-01T09:00:00Z"))).toBe("1 Sep 2026");
  });
});
