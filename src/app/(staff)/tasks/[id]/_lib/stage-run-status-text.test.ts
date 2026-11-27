import { describe, expect, it } from "vitest";
import { stageRunStatusText } from "./stage-run-status-text";

const base = { linkedRecordId: null, decision: null, decidedByName: null, decidedAt: null };

describe("stageRunStatusText", () => {
  it("says so when a Wait until stage follows a due date the task does not have", () => {
    const wait = { ...base, actionType: "WAIT_UNTIL", waitsOnDueDate: true };
    expect(stageRunStatusText(wait, false)).toContain("No due date");
    expect(stageRunStatusText(wait, true)).toContain("completes by itself");
    expect(stageRunStatusText({ ...base, actionType: "WAIT_UNTIL", waitsOnDueDate: false }, false)).toContain("completes by itself");
  });

  it("says an approved stage that did not complete needs approving again", () => {
    const approved = { ...base, actionType: "APPROVAL", decision: "APPROVED", decidedByName: "Mei Ling Tan" };
    expect(stageRunStatusText(approved)).toContain("did not complete");
    expect(stageRunStatusText({ ...base, actionType: "APPROVAL" })).toBe("Waiting for the approver.");
  });
});
