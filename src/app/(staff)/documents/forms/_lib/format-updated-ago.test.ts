import { describe, expect, it } from "vitest";
import { formatUpdatedAgo } from "./format-updated-ago";

const NOW = new Date("2026-11-27T02:00:00Z");

describe("formatUpdatedAgo", () => {
  it("reads like the mockup header", () => {
    expect(formatUpdatedAgo(new Date("2026-11-27T01:00:00Z"), NOW)).toBe("today");
    expect(formatUpdatedAgo(new Date("2026-11-26T09:00:00Z"), NOW)).toBe("yesterday");
    expect(formatUpdatedAgo(new Date("2026-11-20T09:00:00Z"), NOW)).toBe("7 days ago");
  });

  it("falls back to the date after a month", () => {
    expect(formatUpdatedAgo(new Date("2026-09-01T09:00:00Z"), NOW)).toBe("1 Sep 2026");
  });
});
