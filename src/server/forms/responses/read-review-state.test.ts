import { describe, expect, it } from "vitest";
import { readReviewState } from "./read-review-state";

describe("readReviewState", () => {
  it("reads a response with no metadata as new, with no stamp", () => {
    expect(readReviewState(null)).toEqual({ status: "new", at: null, byId: null });
    expect(readReviewState({})).toEqual({ status: "new", at: null, byId: null });
  });

  it("lets a stored state word win over the reviewedAt stamp", () => {
    const state = readReviewState({
      responseReviewStatus: "needs_follow_up",
      reviewedAt: "2026-12-19T10:00:00.000Z",
      reviewedById: "person-1",
    });
    expect(state).toEqual({ status: "needs_follow_up", at: "2026-12-19T10:00:00.000Z", byId: "person-1" });
  });

  it("reads an imported stamp with no stored word as reviewed, with no who", () => {
    expect(readReviewState({ reviewedAt: "2026-12-01T00:00:00.000Z" })).toEqual({
      status: "reviewed",
      at: "2026-12-01T00:00:00.000Z",
      byId: null,
    });
  });

  it("treats an unknown word as new when there is no stamp", () => {
    expect(readReviewState({ responseReviewStatus: "bogus" })).toEqual({ status: "new", at: null, byId: null });
  });
});
