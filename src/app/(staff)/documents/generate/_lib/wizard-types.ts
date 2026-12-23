import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { NO_SECTION_TICKS, type BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import type { FieldUse } from "@/lib/templates/sections/fields-by-section";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { Party, PartyPicks } from "@/lib/templates/party/party-types";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";

export interface WizardTemplate {
  id: string;
  name: string;
  category: string;
  placeholderKeys: string[];
  /** The type and label of each of those keys, from this template's definitions. */
  fieldSpecs: FieldSpec[];
  /** An Oakcloud Word template. */
  wordTemplate: boolean;
  /** A Word template whose Word file has not been imported: it cannot be used to generate documents yet. */
  wordFileMissing: boolean;
  /** What a Word template needs that Oakportal cannot fill yet ("reusable partials"); empty when it is ready. */
  wordNeeds?: string[];
  /** The version this page shows, which the batch is made from. Absent for a Word template: its file is always the newest. */
  version?: number;
  /** Which section uses each key, and the sections in order. Absent for a template without sections: all of it always prints. */
  uses?: FieldUse[];
  sections?: { attrs: SectionAttrs }[];
  /** The company's lists an Oakportal template goes through ({{#each}}), and where. */
  lists?: FieldUse[];
  /** The company fields a Word template names. The server reads its file for those it really prints. */
  recordKeys?: string[];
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
  /** Each company's own answers to the person and fee questions, by company then question, and the record values changed for this batch, by field. */
  companyAnswers: CompanyAnswers;
  /** The sections ticked or unticked by hand, for the batch and for single companies. */
  sectionTicks: BatchSectionTicks;
  /** Who was picked for each list, by company then section tag. */
  people: PartyPicks;
  /** People found by searching the contacts, kept so their names can be shown again. */
  pickedContacts: Record<string, Party>;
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
  companyAnswers: {},
  sectionTicks: NO_SECTION_TICKS,
  people: {},
  pickedContacts: {},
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

