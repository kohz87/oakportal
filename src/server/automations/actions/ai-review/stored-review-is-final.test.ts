import { describe, expect, it } from "vitest";
import { storedReviewIsFinal } from "./stored-review-is-final";

describe("storedReviewIsFinal: a repeat of the same step run does not call the AI again", () => {
  it("is true for a completed review with this run key", () => {
    expect(storedReviewIsFinal({ aiReview: { runKey: "key_ZZ", status: "completed" } }, "key_ZZ")).toBe(true);
  });

  it("is false for a failed review with this run key, so a Retry calls the AI again", () => {
    expect(storedReviewIsFinal({ aiReview: { runKey: "key_ZZ", status: "failed" } }, "key_ZZ")).toBe(false);
  });

  it("is false for another run key, a queued review, or no review", () => {
    expect(storedReviewIsFinal({ aiReview: { runKey: "other", status: "completed" } }, "key_ZZ")).toBe(false);
    expect(storedReviewIsFinal({ aiReview: { runKey: "key_ZZ", status: "queued" } }, "key_ZZ")).toBe(false);
    expect(storedReviewIsFinal({}, "key_ZZ")).toBe(false);
  });
});
