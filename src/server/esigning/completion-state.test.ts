import { describe, expect, it } from "vitest";
import { completionState } from "./completion-state";

const now = new Date("2026-12-12T02:10:00Z");
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60 * 1000);

describe("completionState", () => {
  it("shows nothing for an envelope that is not completed", () => {
    expect(completionState({ status: "SENT", pdfGenerationStatus: "COMPLETED", artifacts: [{}] }, now)).toBeNull();
  });

  it("is ready once the files are made", () => {
    expect(completionState({ status: "COMPLETED", pdfGenerationStatus: "COMPLETED", artifacts: [{}] }, now)).toEqual({ kind: "ready" });
  });

  it("shows nothing for an old completed envelope with no files and no run record, and ready when it has files", () => {
    expect(completionState({ status: "COMPLETED", pdfGenerationStatus: null, artifacts: [] }, now)).toBeNull();
    expect(completionState({ status: "COMPLETED", pdfGenerationStatus: null, artifacts: [{}] }, now)).toEqual({ kind: "ready" });
  });

  it("offers the next automatic try after a failed run", () => {
    const state = completionState(
      { status: "COMPLETED", pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 1, pdfGenerationError: "ENOENT /srv/x/y", artifacts: [] },
      now,
    );
    expect(state).toEqual({
      kind: "failed",
      reason: "Something went wrong while making the files. The details are in the server log.",
      nextTryAt: new Date("2026-12-12T02:30:00Z"),
    });
  });

  it("says there are no automatic tries left after five attempts", () => {
    const state = completionState({ status: "COMPLETED", pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 5, artifacts: [] }, now);
    expect(state).toMatchObject({ kind: "failed", nextTryAt: null });
  });

  it("moves the next try strictly after the current half hour", () => {
    const state = completionState(
      { status: "COMPLETED", pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 1, artifacts: [] },
      new Date("2026-12-12T02:30:00Z"),
    );
    expect(state).toMatchObject({ kind: "failed", nextTryAt: new Date("2026-12-12T03:00:00Z") });
  });

  it("is preparing while a run is fresh, and failed once it has stopped", () => {
    const fresh = { status: "COMPLETED", pdfGenerationStatus: "PROCESSING" as const, pdfGenerationClaimedAt: minutesAgo(1), artifacts: [] };
    expect(completionState(fresh, now)).toEqual({ kind: "preparing" });
    const stopped = completionState({ ...fresh, pdfGenerationClaimedAt: minutesAgo(16) }, now);
    expect(stopped).toMatchObject({ kind: "failed", reason: "The last run stopped before it finished." });
  });

  it("is preparing for a run that has not started, and failed when it has waited too long", () => {
    const fresh = { status: "COMPLETED", pdfGenerationStatus: "PENDING" as const, completedAt: minutesAgo(1), artifacts: [] };
    expect(completionState(fresh, now)).toEqual({ kind: "preparing" });
    const stuck = completionState({ ...fresh, completedAt: minutesAgo(16) }, now);
    expect(stuck).toMatchObject({ kind: "failed", reason: "The files have not been made yet." });
  });

  it("does not call a pending run stale when its times are missing", () => {
    expect(completionState({ status: "COMPLETED", pdfGenerationStatus: "PENDING", completedAt: null, artifacts: [] }, now)).toEqual({ kind: "preparing" });
    expect(completionState({ status: "COMPLETED", pdfGenerationStatus: "PROCESSING", pdfGenerationClaimedAt: null, artifacts: [] }, now)).toEqual({
      kind: "preparing",
    });
  });
});
