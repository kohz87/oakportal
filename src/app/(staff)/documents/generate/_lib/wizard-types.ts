import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { OwnAnswers } from "@/server/generation/setup/own-answers-schema";
import type { MissingField } from "./missing-field";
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
  /** 1: the company and documents. 2: filling them in. 3: sending them for signing. */
  step: 1 | 2 | 3;
  templateIds: string[];
  companyIds: string[];
  category: string;
  /** The template search and the company search are separate, so text typed in one never shows in the other. */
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
  /** The answers that hold for one document only, by company then template. */
  own: OwnAnswers;
  /** The documents somebody wrote in, without the values the records and the answers give, by company then template. */
  wording: Record<string, Record<string, LiveDocument>>;
  /** The version of each template the documents are read from. */
  versions: Record<string, number>;
  /** People found by searching the contacts, kept so their names can be shown again. */
  pickedContacts: Record<string, Party>;
  /** Names this batch when it goes for signing: the server starts one key once, so a copy of the page cannot send it again. */
  sendKey?: string;
  /** What was chosen for signing. The email addresses are not in here: they stay on the page. */
  signing?: SigningChoices;
}

/** remindEvery: days, or null for no reminders. */
export type SigningChoices = { message: string; inTurn: boolean; remindEvery: number | null };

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
  own: {},
  wording: {},
  versions: {},
  pickedContacts: {},
};

export type RunStatus = "NOT_STARTED" | "GENERATING" | "GENERATED" | "FAILED";

export interface RunRow {
  itemId: string;
  documentId: string;
  templateId: string;
  title: string;
  companyId: string;
  companyName: string;
  templateName: string;
  status: RunStatus;
  message: string;
  /** The draft as it was made from what this page shows; null when nobody here has seen it as it is. Known once it is made. */
  revision: number | null;
  /** Why it has to be looked at before it goes out for signing. */
  changed?: string;
  // Placeholder keys the data did not fill (known once the draft is rendered).
  missing: MissingField[];
}

