export interface WizardTemplate {
  id: string;
  name: string;
  category: string;
  placeholderKeys: string[];
  /** An Oakcloud Word template: it cannot be used to generate documents yet. */
  wordTemplate: boolean;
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
  query: string;
  masterValues: Record<string, string>;
}

export const INITIAL_WIZARD_STATE: WizardState = {
  step: 1,
  templateIds: [],
  companyIds: [],
  category: "All",
  query: "",
  masterValues: {},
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

