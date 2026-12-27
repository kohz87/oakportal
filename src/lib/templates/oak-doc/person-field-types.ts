// A per-person question a Word template asks (an "item.<key>" field inside a repeating section of people): the shares each person
// transfers, a certificate number. Number and amount questions can be checked against a shared value (totalOf, the custom field's key):
// the people's answers must add up to it, and a single person's blank answer takes it.
export type OakDocPersonFieldType = "text" | "number" | "currency" | "date";

export type OakDocPersonField = {
  // The key after "item." in the field tag.
  key: string;
  label: string;
  type: OakDocPersonFieldType;
  required: boolean;
  totalOf: string | null;
  // Asked only of a company (an authorised signatory signs for one).
  corporateOnly?: boolean;
  // Made in Oakportal and not said to be optional: it counts as a blank until it is answered, but stops nothing before.
  needed?: true;
  // Made in Oakportal: its answer has to be of its kind, a date also.
  made?: true;
};

// Where an "item.<key>" control sits: in the repeating section with this tag ("repeat.contacts.transferor").
export type OakDocPersonFieldSlot = { section: string; key: string };

// What was typed: section tag, then person key, then field key.
export type OakDocPersonAnswers = Record<string, Record<string, Record<string, string>>>;

// A problem with the answers: a missing or non-numeric one (personKey is set) or answers that do not add up (it is not).
export type OakDocPersonAnswerIssue = { section: string; key: string; personKey?: string; message: string };
