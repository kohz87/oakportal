import { ALL_COMPANIES, ANNUAL_RECURRENCE } from "./shared-definition-parts";
import type { DeadlineRulePreset } from "./preset-types";

// ACRA AGM for non-listed companies: within six months after the FYE. Shares the SG_AGM_DUE code with the starter draft.
export const SG_AGM_PRESET: DeadlineRulePreset = {
  code: "SG_AGM_DUE",
  presetVersion: 1,
  jurisdiction: "SG",
  authority: "ACRA",
  plainRule: "AGM: within six months after the financial year ends (non-listed company)",
  sourceUrls: [
    "https://www.acra.gov.sg/manage/companies/legal-requirements-common-offences/holding-annual-general-meetings/due-dates-requirements/",
  ],
  reviewedOn: "2026-10-01",
  reviewStatus: "PENDING_FIRM_SIGN_OFF",
  requiredInputs: ["Financial period (from the FYE or a confirmed period)"],
  periodSelection: "FINANCIAL_PERIOD",
  revisionAppliesBy: "BASIS_PERIOD_END",
  notes: [
    "A month-end FYE is due on the last day of the sixth following month (31 December FYE is due 30 June).",
    "Listed companies hold the AGM within four months instead; this preset covers non-listed companies.",
    "A private company that sends its financial statements to members within five months, has dispensed with AGMs, or is a dormant exempt company need not hold one; record that period as Not required.",
    "No weekend or public holiday shift.",
  ],
  definition: {
    schemaVersion: 1,
    code: "SG_AGM_DUE",
    name: "Annual general meeting (AGM)",
    description: "ACRA: a non-listed company holds its AGM within six months after the financial year ends. A month-end FYE is due on the last day of the sixth following month.",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "agm-due",
      name: "AGM due date",
      description: "Within six months after the financial year ends",
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "OBLIGATION_PERIOD_END" }, amount: 6 },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  examples: [
    { financialYearEnd: "2026-03-31", yearOfAssessment: 2027, dueDate: "2026-09-30" },
    { financialYearEnd: "2026-06-30", yearOfAssessment: 2027, dueDate: "2026-12-31" },
    { financialYearEnd: "2026-08-31", yearOfAssessment: 2027, dueDate: "2027-02-28" },
    { financialYearEnd: "2026-12-31", yearOfAssessment: 2027, dueDate: "2027-06-30" },
  ],
};
