import type { Document } from "domhandler";

// A parsed Word XML part: the XML declaration kept as written, and the tree. Text and attributes stay as raw XML (entities not decoded).
export type WordXml = { declaration: string; doc: Document };

// What one condition block tests (stored in the file's custom properties).
export type OakDocCondition = { field: string; operator: "truthy" | "equals" | "notEquals"; value?: string };

// One person or row repeated by a repeating section: the printed value of each field tag, and the calendar date (YYYY-MM-DD) behind date fields.
export type OakDocItem = { values: Record<string, string>; dates: Record<string, string> };

// Everything a Word template is filled with. Keys are Oakcloud field tags such as "company.name".
export type OakDocFill = {
  values: Record<string, string>;
  dates: Record<string, string>;
  items: Record<string, OakDocItem[]>;
  // Values conditions are decided on instead of the printed ones (Oakcloud compares stored values: an entity type is
  // "PRIVATE_LIMITED" to a condition, though it prints as words).
  conditionValues?: Record<string, string>;
};

// A person in a contact, officer, signer or authorised-representative list. Details Oakportal does not hold are "". The ID number is
// the masked one; the full number is never read.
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
