import { describe, expect, it } from "vitest";
import { describeNameCheckAssessment } from "./describe-name-check-assessment";
import { describeNameCheckReason } from "./describe-name-check-reason";
import { formatNameCheckDataAsOf } from "./format-name-check-data-as-of";
import { makeUnavailableNameCheck } from "./make-unavailable-name-check";

describe("describeNameCheckAssessment", () => {
  it("says a check that is not available never blocks", () => {
    expect(describeNameCheckAssessment("UNAVAILABLE")).toEqual({ title: "The check is not available now. You can continue.", tone: "warning" });
  });

  it("says a name of only ignored words could not be checked, without 'now'", () => {
    const outcome = describeNameCheckAssessment("UNAVAILABLE", ["NO_COMPARABLE_WORDS"]);
    expect(outcome.title).toBe("This name could not be checked. You can continue.");
    expect(describeNameCheckReason("NO_COMPARABLE_WORDS")).toContain("ignored when names are compared");
  });

  it("does not say 'now' when trying again would not help (too many names)", () => {
    const outcome = describeNameCheckAssessment("UNAVAILABLE", ["TOO_MANY_NAMES"]);
    expect(outcome.title).toBe("This name could not be fully checked. You can continue.");
    expect(outcome.title).not.toContain("now");
    expect(describeNameCheckAssessment("UNAVAILABLE", ["CHECK_TIMED_OUT"]).title).toContain("now");
  });

  it("uses success for an available name and warning for every other outcome", () => {
    expect(describeNameCheckAssessment("AVAILABLE").tone).toBe("success");
    for (const assessment of ["SIMILAR_WARNING", "IDENTICAL", "REVIEW_REQUIRED"] as const) {
      expect(describeNameCheckAssessment(assessment).tone).toBe("warning");
    }
  });
});

describe("describeNameCheckReason", () => {
  it("gives the text for a known code", () => {
    expect(describeNameCheckReason("CHECK_TIMED_OUT")).toBe("The check did not finish in time.");
  });

  it("gives nothing for an unknown code, including names of object properties", () => {
    expect(describeNameCheckReason("NOT_A_CODE")).toBeNull();
    expect(describeNameCheckReason("constructor")).toBeNull();
    expect(describeNameCheckReason("__proto__")).toBeNull();
  });
});

describe("formatNameCheckDataAsOf", () => {
  it("says the date of the register copy, in the app's date words", () => {
    expect(formatNameCheckDataAsOf("2026-12-21T04:00:00.000Z")).toBe("Register data as of 21 Dec 2026");
  });

  it("says nothing when the date is missing or not a date", () => {
    expect(formatNameCheckDataAsOf(null)).toBeNull();
    expect(formatNameCheckDataAsOf("not a date")).toBeNull();
  });
});

describe("makeUnavailableNameCheck", () => {
  it("is unavailable, has no records, and never says the name is available", () => {
    const result = makeUnavailableNameCheck("ZZUXTEST", "2026-12-22T00:00:00.000Z", "CHECK_UNAVAILABLE", "client");
    expect(result).toEqual({
      name: "ZZUXTEST",
      available: false,
      assessment: "UNAVAILABLE",
      checkedAt: "2026-12-22T00:00:00.000Z",
      dataAsOf: null,
      records: [],
      reasonCodes: ["CHECK_UNAVAILABLE"],
      source: "client",
    });
  });
});
