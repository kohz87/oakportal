import { ALL_COMPANIES, ANNUAL_RECURRENCE } from "./shared-definition-parts";
import type { DeadlineRulePreset } from "./preset-types";

// IRAS Form C / C-S / C-S (Lite): 30 November of the Year of Assessment.
export const SG_FORM_C_PRESET: DeadlineRulePreset = {
  code: "SG_FORM_C",
  presetVersion: 1,
  jurisdiction: "SG",
  authority: "IRAS",
  plainRule: "Corporate income tax return: 30 November of the Year of Assessment",
  sourceUrls: [
    "https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/basic-guide-to-corporate-income-tax-for-companies",
    "https://www.iras.gov.sg/taxes/corporate-income-tax/basics-of-corporate-income-tax/corporate-income-tax-filing-season-2026",
  ],
  reviewedOn: "2026-09-27",
  reviewStatus: "PENDING_FIRM_SIGN_OFF",
  requiredInputs: ["Year of Assessment (suggested as FYE year + 1)"],
  periodSelection: "YEAR_OF_ASSESSMENT",
  revisionAppliesBy: "YEAR_OF_ASSESSMENT",
  notes: [
    "Form C, C-S and C-S (Lite) are one annual filing; the form is an attribute, not a separate deadline.",
    "An ECI waiver does not waive this return. Dormancy does not remove it either.",
    "First accounts spanning more than one YA need an explicit basis allocation.",
  ],
  definition: {
    schemaVersion: 1,
    code: "SG_FORM_C",
    name: "Corporate income tax return (Form C / C-S / C-S Lite)",
    description: "IRAS: 30 November of the Year of Assessment. The normal YA is the year after the financial year ends.",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "form-c-due",
      name: "Corporate income tax return due date",
      description: "30 November of the Year of Assessment",
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "FIXED_DATE_IN_ASSESSMENT_YEAR", month: 11, day: 30 },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  examples: [
    { financialYearEnd: "2025-03-31", yearOfAssessment: 2026, dueDate: "2026-11-30" },
    { financialYearEnd: "2026-03-31", yearOfAssessment: 2027, dueDate: "2027-11-30" },
    { financialYearEnd: "2025-12-31", yearOfAssessment: 2026, dueDate: "2026-11-30" },
  ],
};
