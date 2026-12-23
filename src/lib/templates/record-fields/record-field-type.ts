// How a changed record value is typed: "yearEnd" is a day and a month ("31 Dec").
export type RecordFieldType = "text" | "textarea" | "date" | "yearEnd";

const TYPES: Readonly<Record<string, RecordFieldType>> = {
  "company.name": "text",
  "company.incorporationDate": "date",
  "company.registeredAddress": "textarea",
  "company.address.letter": "textarea",
  "company.address.block": "text",
  "company.address.street": "text",
  "company.address.level": "text",
  "company.address.unit": "text",
  "company.address.building": "text",
  "company.address.postalCode": "text",
  "company.financialYearEnd": "yearEnd",
  "company.firstFinancialYearEnd": "date",
  "company.lastAgmDate": "date",
  "company.primaryActivity": "text",
  "company.secondaryActivity": "text",
  "company.gstRegistrationDate": "date",
  "company.auditorName": "text",
  "company.auditorAddress": "textarea",
};

// The type of a company record field whose value may be changed for one batch, or null for every other key. Left out on purpose: the UEN and
// GST number, money and share totals, the entity type and status (they decide the wording), the firm, and anything about a person: people are
// picked, so no name ever stands beside somebody else's details.
export function recordFieldType(key: string): RecordFieldType | null {
  return Object.hasOwn(TYPES, key) ? TYPES[key]! : null;
}
