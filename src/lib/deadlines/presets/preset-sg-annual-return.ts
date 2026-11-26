import { ALL_COMPANIES, ANNUAL_RECURRENCE } from "./shared-definition-parts";
import type { DeadlineRulePreset } from "./preset-types";

// ACRA annual return for non-listed companies: within seven months after the FYE.
export const SG_ANNUAL_RETURN_PRESET: DeadlineRulePreset = {
  code: "SG_ANNUAL_RETURN",
  presetVersion: 1,
  jurisdiction: "SG",
  authority: "ACRA",
  plainRule: "Annual return: within seven months after the financial year ends (non-listed company)",
  sourceUrls: [
    "https://www.acra.gov.sg/manage/companies/legal-requirements-common-offences/filing-annual-returns-companies/deadline-requirements/",
  ],
  reviewedOn: "2026-10-01",
  reviewStatus: "PENDING_FIRM_SIGN_OFF",
  requiredInputs: ["Financial period (from the FYE or a confirmed period)"],
  periodSelection: "FINANCIAL_PERIOD",
  revisionAppliesBy: "BASIS_PERIOD_END",
  notes: [
    "A month-end FYE is due on the last day of the seventh following month (31 December FYE is due 31 July).",
    "Listed companies file within five months; a company keeping a branch register outside Singapore gets one more month.",
    "Due even when the company is dormant, exempt from holding an AGM, or has a tax waiver.",
    "No weekend or public holiday shift.",
  ],
  definition: {
    schemaVersion: 1,
    code: "SG_ANNUAL_RETURN",
    name: "Annual return (AR)",
    description: "ACRA: a non-listed company files its annual return within seven months after the financial year ends. A month-end FYE is due on the last day of the seventh following month.",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "annual-return-due",
      name: "Annual return due date",
      description: "Within seven months after the financial year ends",
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 7 },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  examples: [
    { financialYearEnd: "2026-03-31", yearOfAssessment: 2027, dueDate: "2026-10-31" },
    { financialYearEnd: "2026-06-30", yearOfAssessment: 2027, dueDate: "2027-01-31" },
    { financialYearEnd: "2026-07-31", yearOfAssessment: 2027, dueDate: "2027-02-28" },
    { financialYearEnd: "2026-12-31", yearOfAssessment: 2027, dueDate: "2027-07-31" },
  ],
};
