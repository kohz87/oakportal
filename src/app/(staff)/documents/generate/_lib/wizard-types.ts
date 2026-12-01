import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";

export interface WizardTemplate {
  id: string;
  name: string;
  category: string;
  placeholderKeys: string[];
  /** An Oakcloud Word template. */
  wordTemplate: boolean;
  /** A Word template whose Word file has not been imported: it cannot be used to generate documents yet. */
  wordFileMissing: boolean;
  /** What a Word template needs that Oakportal cannot fill yet ("reusable partials"); empty when it is ready. */
  wordNeeds?: string[];
}

export interface WizardPreset {
  id: string;
  name: string;
  templateIds: string[];
}

export interface WizardCompany {
  id: string;
  name: string;
  uen: string;
}

export interface WizardState {
  step: number;
  templateIds: string[];
  companyIds: string[];
  category: string;
  /** The template search (step 1) and the company search (step 2) are separate, so text typed in one never shows in the other. */
  query: string;
  companyQuery: string;
  masterValues: Record<string, string>;
  /** Answers to the Word templates' per-person questions, by company. */
  personAnswers: Record<string, OakDocPersonAnswers>;
}

export const INITIAL_WIZARD_STATE: WizardState = {
  step: 1,
  templateIds: [],
  companyIds: [],
  category: "All",
  query: "",
  companyQuery: "",
  masterValues: {},
  personAnswers: {},
};

export type RunStatus = "NOT_STARTED" | "GENERATING" | "GENERATED" | "FAILED";

export interface RunRow {
  title: string;
  companyId: string;
  companyName: string;
  templateName: string;
  status: RunStatus;
  message: string;
  // Placeholder keys the data did not fill (known once the draft is rendered).
  missing: string[];
}

