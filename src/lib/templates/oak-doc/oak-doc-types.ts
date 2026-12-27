import type { Document } from "domhandler";
import type { OakDocAgreement } from "./oak-doc-agreement-types";

// A parsed Word XML part: the XML declaration kept as written, and the tree. Text and attributes stay as raw XML (entities not decoded).
export type WordXml = { declaration: string; doc: Document };

// What one condition block tests (stored in the file's custom properties).
export type OakDocCondition = { field: string; operator: "truthy" | "equals" | "notEquals"; value?: string };

// One person or row repeated by a repeating section: the printed value of each field tag, and the calendar date (YYYY-MM-DD) behind date fields.
// person is the name the person is listed by, which keeps their answers to the template's per-person questions.
// key is the key that name gives the person in their section's list (set when the section has per-person questions).
// recordKey is the officer or shareholder record the item was built from; idKey is the record whose full ID number the item may print
// ("officer:<id>", "shareholder:<id>" or "contact:<id>"). fromContacts: found among the contacts, not on the company's own list. None is printed.
export type OakDocItem = { values: Record<string, string>; dates: Record<string, string>; person?: string; key?: string; recordKey?: string; idKey?: string; fromContacts?: true };

// Everything a Word template is filled with. Keys are Oakcloud field tags such as "company.name".
export type OakDocFill = {
  values: Record<string, string>;
  dates: Record<string, string>;
  items: Record<string, OakDocItem[]>;
  // Values conditions are decided on instead of the printed ones (Oakcloud compares stored values: an entity type is
  // "PRIVATE_LIMITED" to a condition, though it prints as words).
  conditionValues?: Record<string, string>;
  // The agreement the letter is for (an engagement letter), which fills the services, fees and companies slots.
  agreement?: OakDocAgreement;
  // For a printed value outside a repeating section that is an ID number: whose it is (see OakDocItem.idKey), by tag.
  idKeys?: Record<string, string>;
};

// A person in a contact, officer, signer or authorised-representative list. Details Oakportal does not hold are "". The ID number is
// the masked one; a generation run swaps in the full number by idKey (see with-full-id-numbers.ts).
export type OakDocPerson = {
  name: string;
  role: string;
  rawRole: string;
  email: string;
  phone: string;
  address: string;
  identificationNumber: string;
  idLabel: string;
  isCorporate: boolean;
  nationality: string;
  appointmentDate: Date | null;
  idKey?: string;
  // The record they were read from, for somebody without an ID number here ("officer:<id>").
  recordKey?: string;
  // Whose record it is among the officers of the company (groupPartyRows), so that one person with two posts is listed once.
  personKey?: string;
  // Chosen from the contacts, not for a post of the company.
  fromContacts?: true;
};

export type OakDocPeople = {
  contacts: OakDocPerson[];
  officers: OakDocPerson[];
  signers: OakDocPerson[];
  representatives: OakDocPerson[];
};

// unresolvedTags: fields with no value (left visible, reported as missing). blankedTags: section fields Oakportal holds no record of
// (printed blank, reported as left blank, not missing).
export type OakDocFillResult = { bytes: Uint8Array; unresolvedTags: string[]; blankedTags: string[] };
