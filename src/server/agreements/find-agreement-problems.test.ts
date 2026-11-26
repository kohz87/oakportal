import { describe, expect, it } from "vitest";
import { findAgreementProblems, type ProblemItem } from "./find-agreement-problems";

const base: ProblemItem = {
  serviceName: "Annual compliance",
  requiredFields: [{ key: "ya", label: "Year of assessment" }],
  fieldValues: { ya: "2026" },
  feeLines: [{ description: "Annual fee", companyName: "Kopi Lane Holdings Pte Ltd", amountCents: 220000 }],
};

describe("findAgreementProblems", () => {
  it("is empty when every field and fee is set", () => {
    expect(findAgreementProblems([base])).toEqual([]);
  });

  it("names a blank required field", () => {
    const problems = findAgreementProblems([{ ...base, fieldValues: { ya: "  " } }]);
    expect(problems).toEqual(["Annual compliance: enter Year of assessment."]);
  });

  it("accepts a zero fee that is marked included or tiered", () => {
    const fee = { description: "Filing fee", companyName: "Harbourline Logistics Pte Ltd", amountCents: 0 };
    expect(findAgreementProblems([{ ...base, feeLines: [{ ...fee, isIncluded: true }, { ...fee, hasTiers: true }] }])).toEqual([]);
  });

  it("names a fee still at zero", () => {
    const problems = findAgreementProblems([{ ...base, feeLines: [{ description: "Filing fee", companyName: "Harbourline Logistics Pte Ltd", amountCents: 0 }] }]);
    expect(problems).toEqual(["Annual compliance: set the amount for Filing fee (Harbourline Logistics Pte Ltd)."]);
  });
});
