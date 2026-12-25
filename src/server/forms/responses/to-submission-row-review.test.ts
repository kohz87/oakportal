import { describe, expect, it } from "vitest";
import { toSubmissionRow } from "./to-submission-row";

// The AI review column of the responses list reads the review stored on the response, so it stays after the automation is archived.
const shaped = (metadata: unknown, hasUnresolvedAiWarning = false) =>
  toSubmissionRow({ row: { id: "zzrow", answers: {}, metadata, hasUnresolvedAiWarning }, sentToIntake: false, columns: [], questions: { fields: [], removed: [] }, attachments: [] }).aiReview;

const review = (extra: Record<string, unknown>) => ({ aiReview: { status: "completed", severity: "low", runKey: "zz", ...extra } });

describe("the AI review status of a response row", () => {
  it("is taken from the response's own stored review", () => {
    expect(shaped(review({ reviewRequired: false }))).toEqual({ text: "No warnings", tone: "grey" });
    expect(shaped(review({ reviewRequired: true }))).toEqual({ text: "Warning resolved", tone: "green" });
    expect(shaped(review({ reviewRequired: true }), true)).toEqual({ text: "Needs a look", tone: "amber" });
    expect(shaped(review({ status: "failed" }))).toEqual({ text: "Did not finish", tone: "grey" });
  });

  it("says there is no review when none is stored", () => {
    expect(shaped({})).toEqual({ text: "No review", tone: "grey" });
    expect(shaped(null)).toEqual({ text: "No review", tone: "grey" });
  });
});
