import { describe, expect, it } from "vitest";
import { AcraSyncError } from "./acra-sync-error";
import { acraSyncFailureMessage } from "./acra-sync-failure-message";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import { toAcraSyncError } from "./to-acra-sync-error";
import { AcraLockLostError } from "./acra-lock-lost-error";

// Regression: raw internal errors (paths, host names, "fetch failed") reached everyone who can read /acra.
describe("acraSyncFailureMessage", () => {
  it("is the fixed generic text for any error that is not an AcraSyncError", () => {
    for (const err of [new Error("connect ECONNREFUSED 10.0.0.5:5432 at /srv/app/node_modules/pg"), new TypeError("fetch failed"), "boom", null]) {
      expect(acraSyncFailureMessage(err)).toBe(ACRA_MESSAGES.generic);
    }
  });

  it("is the fixed message of an AcraSyncError, never its cause", () => {
    const err = new AcraSyncError(ACRA_MESSAGES.download, { cause: new Error("dataset d_x CSV download returned 503 on host 10.0.0.5") });
    expect(acraSyncFailureMessage(err)).toBe(ACRA_MESSAGES.download);
  });
});

describe("toAcraSyncError", () => {
  it("wraps a plain failure with the stage's message and keeps the detail as the cause", () => {
    const cause = new Error("getaddrinfo ENOTFOUND api-open.data.gov.sg");
    const wrapped = toAcraSyncError(cause, ACRA_MESSAGES.link);
    expect(wrapped).toBeInstanceOf(AcraSyncError);
    expect(wrapped.message).toBe(ACRA_MESSAGES.link);
    expect(wrapped.cause).toBe(cause);
  });

  it("says a stopped download took too long", () => {
    const abort = Object.assign(new Error("This operation was aborted"), { name: "AbortError" });
    expect(toAcraSyncError(abort, ACRA_MESSAGES.format).message).toBe(ACRA_MESSAGES.timeout);
  });

  it("leaves an AcraSyncError and a lost lock as they are", () => {
    const own = new AcraSyncError(ACRA_MESSAGES.empty);
    const lost = new AcraLockLostError();
    expect(toAcraSyncError(own, ACRA_MESSAGES.format)).toBe(own);
    expect(toAcraSyncError(lost, ACRA_MESSAGES.format)).toBe(lost);
  });
});
