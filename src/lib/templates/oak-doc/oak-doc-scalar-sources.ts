// Where each Oakcloud field tag takes its value from in the data Oakportal fills templates with (see build-snapshot-data.ts). A tag
// that is not listed has no source here: its control keeps its placeholder and the document lists it as missing.
export const OAK_DOC_SCALAR_SOURCES: Readonly<Record<string, string>> = {
  "company.name": "company.name",
  "company.uen": "company.uen",
  "company.registeredAddress": "company.registeredAddress",
  "company.incorporationDate": "company.incorporationDate",
  "company.entityType": "company.entityType",
  "company.paidUpCapital": "company.paidUpCapital",
  "company.capital": "company.paidUpCapital",
  "company.financialYearEnd": "company.financialYearEnd",
  "selectedContact.name": "contact.name",
  "selectedContact.email": "contact.email",
  "selectedContact.phone": "contact.phone",
  "system.currentDate": "today",
};

// Tags that print a calendar date, so a control may ask for its own date pattern.
export const OAK_DOC_DATE_TAGS: readonly string[] = ["company.incorporationDate", "system.currentDate"];
