import { describe, expect, it } from "vitest";
import { computeCoverageIssues, type CoverageFeeLine, type CoverageService } from "./compute-coverage-issues";

const prepaidLine: CoverageFeeLine = {
  id: "fl1",
  isActive: true,
  billingTiming: "PREPAID",
  billingFrequency: "ANNUALLY",
  billingStartDate: "2026-04-01",
  postpaidTrigger: null,
  amountCents: BigInt(22000),
  tieredPricing: null,
};

function service(patch: Partial<CoverageService>): CoverageService {
  return { id: "cs1", companyId: "co1", status: "ACTIVE", billingDisposition: "CONFIGURED", feeLines: [prepaidLine], ...patch };
}

describe("computeCoverageIssues", () => {
  it("finds nothing for a configured service with a complete fee line", () => {
    expect(computeCoverageIssues(service({}))).toEqual([]);
  });

  it("flags an active service with no fee line as an error", () => {
    const issues = computeCoverageIssues(service({ feeLines: [] }));
    expect(issues.map((i) => [i.type, i.severity])).toEqual([["MISSING_FEE_LINES", "ERROR"]]);
  });

  it("ignores paused, ended and not-required services", () => {
    expect(computeCoverageIssues(service({ status: "PAUSED", feeLines: [] }))).toEqual([]);
    expect(computeCoverageIssues(service({ status: "ENDED", feeLines: [] }))).toEqual([]);
    expect(computeCoverageIssues(service({ billingDisposition: "NOT_REQUIRED", feeLines: [] }))).toEqual([]);
  });

  it("flags a prepaid line without a start date, and a warning for unreviewed billing", () => {
    const issues = computeCoverageIssues(service({ billingDisposition: "UNREVIEWED", feeLines: [{ ...prepaidLine, billingStartDate: null }] }));
    expect(issues.map((i) => i.type).sort()).toEqual(["MISSING_DISPOSITION", "MISSING_START_DATE"].sort());
    expect(issues.find((i) => i.type === "MISSING_DISPOSITION")?.severity).toBe("WARNING");
  });

  it("flags a postpaid line that has no filing trigger and a zero fixed amount", () => {
    const issues = computeCoverageIssues(service({
      feeLines: [{ ...prepaidLine, billingTiming: "POSTPAID", postpaidTrigger: null, amountCents: BigInt(0) }],
    }));
    expect(issues.map((i) => i.type).sort()).toEqual(["INVALID_AMOUNT_OR_CURRENCY", "MISSING_SCHEDULE_PARAMETER"].sort());
  });

  it("keys each issue by type and fee line so reruns update rather than duplicate", () => {
    const issues = computeCoverageIssues(service({ feeLines: [{ ...prepaidLine, billingStartDate: null }] }));
    expect(issues.map((i) => i.issueKey)).toEqual(["MISSING_START_DATE:fl1"]);
  });
});
