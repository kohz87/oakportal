import type { FieldSpec } from "@/lib/templates/fields/field-spec";

// The groups a template can limit a person question to. No group means anyone.
export const PERSON_GROUPS = ["directors", "secretaries", "shareholders", "contacts"] as const;
export type PersonGroup = (typeof PERSON_GROUPS)[number];
// "officers" holds the other posts (a chief executive, an auditor): offered only when anyone may be picked.
export type PersonHeading = PersonGroup | "officers";

export const PERSON_HEADING_LABELS: Record<PersonHeading, string> = {
  directors: "Directors",
  secretaries: "Secretaries",
  shareholders: "Shareholders",
  officers: "Other officers",
  contacts: "Contacts",
};

// A question each company of a batch answers for itself. details are the other values the picked person supplies.
export type CompanyQuestion = { key: string; label: string } & (
  | { type: "person"; groups: PersonGroup[]; peopleOnly: boolean; details: FieldSpec[] }
  | { type: "fee"; service: string | null }
);
export type PersonQuestionSpec = Extract<CompanyQuestion, { type: "person" }>;
export type FeeQuestionSpec = Extract<CompanyQuestion, { type: "fee" }>;

// One of a company's current people, as the browser gets them. detail tells two people of one name apart; an ID number in it is masked.
export type CompanyPerson = { key: string; name: string; headings: PersonHeading[]; corporate: boolean; detail: string };

// A fee on one of a company's active services. fixed is false for a fee priced by quantity, which has no single amount to fill in; amount is what a
// fixed fee prints.
export type CompanyFee = { id: string; label: string; service: string; family: string; fixed: boolean; amount: string | null };

// What one company offers. contactsHidden: the person may not read contacts, so the list may be short of some and there is no search.
// fees is null when the person may not see fees (nothing about them leaves the server).
export type CompanySource = { companyId: string; companyName: string; people: CompanyPerson[]; contactsHidden: boolean; fees: CompanyFee[] | null };

// Where a picked person was found: on the company's own list, or among all contacts with Someone else. A pick from the list ends when the
// person leaves it.
export const PERSON_ORIGINS = ["listed", "other"] as const;
export type PersonOrigin = (typeof PERSON_ORIGINS)[number];

// One answer: a person (by key), a fee (by id), text typed instead (with a typed person's other details), or nothing on purpose.
// Only answers kept before 23 December 2026 have a person without an origin.
export type CompanyAnswer = { person: string; origin?: PersonOrigin } | { fee: string } | { text: string; details?: Record<string, string> } | { none: true };
// By company, then by the question's key.
export type CompanyAnswers = Record<string, Record<string, CompanyAnswer>>;
// What a batch item keeps: a fee is already the amount it stood for when the batch started.
export type StoredCompanyAnswer = Extract<CompanyAnswer, { person: string; origin?: PersonOrigin } | { text: string }>;
