import type { MilestoneExpression } from "../date-expression-schema";
import type { RecurrenceDefinition } from "../recurrence-schema";

// A rule definition as stored: a version's recurrence, applicability, parameters and milestones.
export type PresetMilestone = {
  key: string;
  name: string;
  description: string | null;
  type: "STATUTORY" | "CLIENT" | "INTERNAL";
  generationMode: "ONCE_PER_CYCLE";
  expression: MilestoneExpression;
  businessDayAdjustment: "NONE" | "PREVIOUS" | "NEXT";
  displayOrder: number;
  isActive: boolean;
};

export type PresetDefinition = {
  schemaVersion: 1;
  code: string;
  name: string;
  description: string | null;
  recurrence: RecurrenceDefinition;
  applicability: { schemaVersion: 1; kind: "ALL"; conditions: [] };
  parameters: [];
  milestones: PresetMilestone[];
};

export type DeadlineRulePresetCode = "SG_ECI" | "SG_FORM_C" | "SG_AGM_DUE" | "SG_ANNUAL_RETURN";

export type DeadlineRulePreset = {
  code: DeadlineRulePresetCode;
  presetVersion: number;
  jurisdiction: "SG";
  authority: "IRAS" | "ACRA";
  plainRule: string;
  sourceUrls: string[];
  reviewedOn: string;
  reviewStatus: "PENDING_FIRM_SIGN_OFF" | "APPROVED";
  requiredInputs: string[];
  periodSelection: "FINANCIAL_PERIOD" | "YEAR_OF_ASSESSMENT";
  revisionAppliesBy: "BASIS_PERIOD_END" | "YEAR_OF_ASSESSMENT";
  notes: string[];
  definition: PresetDefinition;
  examples: { financialYearEnd: string; yearOfAssessment: number; dueDate: string }[];
};
