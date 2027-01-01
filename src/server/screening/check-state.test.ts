import { expect, it } from "vitest";
import { checkState, type CheckWithRun } from "./check-state";

const at = (day: string) => new Date(day + "T00:00:00Z");
const NEWEST: CheckWithRun = { status: "NOT_RUN", submittedAt: null, checkedAt: null, createdAt: at("2026-12-30"), errorCode: null, run: { status: "RUNNING", errorCode: null } };
const NOTHING = { progress: null, failure: null };

it("says how far a check is while its run is under way", () => {
  expect(checkState(undefined, null)).toEqual(NOTHING);
  expect(checkState({ ...NEWEST, run: { status: "QUEUED", errorCode: null } }, null).progress).toBe("Waiting");
  expect(checkState({ ...NEWEST, submittedAt: at("2026-12-30") }, null).progress).toBe("Checking now");
});

it("keeps saying that a search had no result until something newer is recorded", () => {
  const failed: CheckWithRun = { ...NEWEST, status: "ERROR", errorCode: "TIMEOUT", checkedAt: at("2026-12-30"), run: { status: "FAILED", errorCode: "TIMEOUT" } };
  const failure = { reason: "Sentroweb took too long to answer.", isSearched: true };
  expect(checkState(failed, null).failure).toEqual(failure);
  expect(checkState(failed, at("2026-12-29").toISOString()).failure).toEqual(failure);
  expect(checkState(failed, at("2026-12-31").toISOString())).toEqual(NOTHING);
});

it("a name the run did not get to has the run's reason", () => {
  expect(checkState({ ...NEWEST, run: { status: "FAILED", errorCode: "LOGIN_FAILED" } }, null).failure).toEqual({ reason: "Sentroweb did not accept the saved sign-in.", isSearched: false });
  expect(checkState({ ...NEWEST, status: "CLEAR", checkedAt: at("2026-12-30"), run: { status: "COMPLETED", errorCode: null } }, null)).toEqual(NOTHING);
});
