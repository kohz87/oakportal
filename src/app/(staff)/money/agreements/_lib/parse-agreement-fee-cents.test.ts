import { describe, expect, it } from "vitest";
import { parseAgreementFeeCents } from "./parse-agreement-fee-cents";

describe("parseAgreementFeeCents", () => {
  it("reads dollars with or without cents and separators", () => {
    expect(parseAgreementFeeCents("2,200.50")).toBe(220050);
    expect(parseAgreementFeeCents("S$2200")).toBe(220000);
    expect(parseAgreementFeeCents("0.5")).toBe(50);
    expect(parseAgreementFeeCents("0")).toBe(0);
  });

  it("rejects anything that is not an amount", () => {
    expect(parseAgreementFeeCents("")).toBeNull();
    expect(parseAgreementFeeCents("12.345")).toBeNull();
    expect(parseAgreementFeeCents("-4")).toBeNull();
    expect(parseAgreementFeeCents("abc")).toBeNull();
  });
});
