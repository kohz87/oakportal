import { ALL_COMPANIES, ANNUAL_RECURRENCE } from "./shared-definition-parts";
import type { PresetDefinition } from "./preset-types";
import { SG_ECI_PRESET } from "./preset-sg-eci";
import { SG_FORM_C_PRESET } from "./preset-sg-form-c";

// Starter drafts seeded for a new workspace. ECI and the tax return use the reviewed period presets.
// The two accounts-based starters need Company.accountsDueDate, which the date engine does not receive
// yet, so they preview as missing input until they are replaced by a period preset.
export const STARTER_DEFINITIONS: PresetDefinition[] = [
  {
    schemaVersion: 1,
    code: "SG_AGM_DUE",
    name: "Singapore AGM Due Date",
    description: "Starter statutory AGM rule due one month before Company.accountsDueDate",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "agm-due",
      name: "AGM due date",
      description: null,
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "ADD_MONTHS", source: { kind: "COMPANY_FIELD", field: "accountsDueDate" }, amount: -1 },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  {
    schemaVersion: 1,
    code: "SG_ANNUAL_RETURN",
    name: "Singapore Annual Return",
    description: "Starter statutory Annual Return rule sourced from Company.accountsDueDate",
    recurrence: ANNUAL_RECURRENCE,
    applicability: ALL_COMPANIES,
    parameters: [],
    milestones: [{
      key: "annual-return-due",
      name: "Annual Return due date",
      description: null,
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      expression: { kind: "SOURCE", source: { kind: "COMPANY_FIELD", field: "accountsDueDate" } },
      businessDayAdjustment: "NONE",
      displayOrder: 0,
      isActive: true,
    }],
  },
  SG_ECI_PRESET.definition,
  SG_FORM_C_PRESET.definition,
];
