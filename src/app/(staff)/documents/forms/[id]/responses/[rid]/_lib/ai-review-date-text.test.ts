import { describe, expect, it } from "vitest";
import { aiReviewDateText } from "./ai-review-date-text";

describe("aiReviewDateText", () => {
  it("writes a stored date day-first in Singapore time", () => {
    expect(aiReviewDateText("2026-12-19T16:30:00.000Z")).toContain("20 Dec 2026");
  });
  it("is null for nothing or junk", () => {
    expect(aiReviewDateText(null)).toBeNull();
    expect(aiReviewDateText("not a date")).toBeNull();
  });
});
