// The placeholders a template author can insert. Keys match the data built by build-snapshot-data.ts.
export type PlaceholderGroup = "Company" | "Contact" | "Firm" | "Date";

export type PlaceholderEntry = {
  key: string;
  label: string;
  group: PlaceholderGroup;
};

export type RepeatBlock = {
  list: "officers" | "shareholders";
  alias: string;
  label: string;
  fields: readonly PlaceholderEntry[];
};

export const PLACEHOLDER_CATALOGUE: readonly PlaceholderEntry[] = [
  { key: "company.name", label: "Company name", group: "Company" },
  { key: "company.uen", label: "UEN", group: "Company" },
  { key: "company.entityType", label: "Entity type", group: "Company" },
  { key: "company.status", label: "Status", group: "Company" },
  { key: "company.incorporationDate", label: "Incorporation date", group: "Company" },
  { key: "company.registeredAddress", label: "Registered address", group: "Company" },
  { key: "company.address.letter", label: "Registered address, line by line", group: "Company" },
  { key: "company.address.block", label: "Address: block", group: "Company" },
  { key: "company.address.street", label: "Address: street", group: "Company" },
  { key: "company.address.level", label: "Address: level", group: "Company" },
  { key: "company.address.unit", label: "Address: unit", group: "Company" },
  { key: "company.address.building", label: "Address: building", group: "Company" },
  { key: "company.address.postalCode", label: "Address: postal code", group: "Company" },
  { key: "company.homeCurrency", label: "Home currency", group: "Company" },
  { key: "company.paidUpCapital", label: "Paid-up capital", group: "Company" },
  { key: "company.issuedCapital", label: "Issued capital", group: "Company" },
  { key: "company.financialYearEnd", label: "Financial year end", group: "Company" },
  { key: "company.firstFinancialYearEnd", label: "First financial year end", group: "Company" },
  { key: "company.lastAgmDate", label: "Last AGM date", group: "Company" },
  { key: "company.directorsFees", label: "Directors' fees", group: "Company" },
  { key: "company.shareClasses", label: "Share classes", group: "Company" },
  { key: "company.primaryActivity", label: "Business activity", group: "Company" },
  { key: "company.secondaryActivity", label: "Second business activity", group: "Company" },
  { key: "company.gstNumber", label: "GST number", group: "Company" },
  { key: "company.gstRegistrationDate", label: "GST registration date", group: "Company" },
  { key: "company.auditorName", label: "Auditor", group: "Company" },
  { key: "company.auditorAddress", label: "Auditor's address", group: "Company" },
  { key: "directors.isPlural", label: "More than one director", group: "Company" },
  { key: "shareholders.isPlural", label: "More than one shareholder", group: "Company" },
  { key: "contact.name", label: "Primary contact name", group: "Contact" },
  { key: "contact.email", label: "Primary contact email", group: "Contact" },
  { key: "contact.phone", label: "Primary contact phone", group: "Contact" },
  { key: "firm.name", label: "Firm name", group: "Firm" },
  { key: "firm.address", label: "Firm address", group: "Firm" },
  { key: "firm.uen", label: "Firm UEN", group: "Firm" },
  { key: "today", label: "Today's date", group: "Date" },
];

export const REPEAT_BLOCKS: readonly RepeatBlock[] = [
  {
    list: "officers",
    alias: "officer",
    label: "Each officer",
    fields: [
      { key: "officer.name", label: "Name", group: "Company" },
      { key: "officer.role", label: "Role", group: "Company" },
      { key: "officer.idNumber", label: "ID number", group: "Company" },
      { key: "officer.nationality", label: "Nationality", group: "Company" },
      { key: "officer.address", label: "Address", group: "Company" },
      { key: "officer.appointmentDate", label: "Appointment date", group: "Company" },
    ],
  },
  {
    list: "shareholders",
    alias: "shareholder",
    label: "Each shareholder",
    fields: [
      { key: "shareholder.name", label: "Name", group: "Company" },
      { key: "shareholder.shareClass", label: "Share class", group: "Company" },
      { key: "shareholder.shares", label: "Number of shares", group: "Company" },
      { key: "shareholder.percentage", label: "Percentage held", group: "Company" },
    ],
  },
];
