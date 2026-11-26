import { ALL_COMPANIES, ANNUAL_RECURRENCE } from "./shared-definition-parts";
import type { DeadlineRulePreset } from "./preset-types";

// IRAS ECI: within three months after the financial year ends; month-end FYE is last day of 3rd month.
export const SG_ECI_PRESET: DeadlineRulePreset = {
  code: "SG_ECI",
  presetVersion: 1,
  jurisdiction: "SG",
  authority: "IRAS",
  plainRule: "ECI: within three months after the financial year ends",
  sourceUrls: [
    "https://www.iras.gov.sg/taxes/corporate-income-tax/estimated-chargeable-income-%28eci%29-filing",
    "https://www.iras.gov.sg/due-dates",
  ],
  reviewedOn: "2026-09-27",
  reviewStatus: "PENDING_FIRM_SIGN_OFF",
  requiredInputs: ["Financial period (from the FYE or a confirmed period)"],
  periodSelection: "FINANCIAL_PERIOD",
  revisionAppliesBy: "BASIS_PERIOD_END",
  notes: [
    "A month-end FYE is due on the last day of the third following month (30 September FYE is due 31 December).",
    "Waived only when the period meets the IRAS waiver (revenue of S$5 million or less and nil ECI); record that assessment per period.",
    "No weekend or public holiday shift.",
    "A non-month-end, changed or first FYE needs a reviewed period before its date is relied on.",
  ],
  definition: {
    schemaVersion: 1,
    code: "SG_ECI",
    name: "Estimated Chargeable Income (ECI)",
    description: "IRAS: within three months after the financial year ends. A month-end FYE is due on the last day of the third following month.",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "eci-due",
      name: "ECI due date",
      description: "Within three months after the financial year ends",
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 3 },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  examples: [
    { financialYearEnd: "2026-03-31", yearOfAssessment: 2027, dueDate: "2026-06-30" },
    { financialYearEnd: "2026-06-30", yearOfAssessment: 2027, dueDate: "2026-09-30" },
    { financialYearEnd: "2026-09-30", yearOfAssessment: 2027, dueDate: "2026-12-31" },
    { financialYearEnd: "2026-12-31", yearOfAssessment: 2027, dueDate: "2027-03-31" },
  ],
};
