import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

export type PersonField = { key: string; label: string };

// What is known of a contact, a signer or an authorised representative: person-item.ts fills the same for each.
const CONTACT_FIELDS = [
  { name: "name", label: "Name" },
  { name: "role", label: "Role" },
  { name: "email", label: "Email" },
  { name: "phone", label: "Phone" },
  { name: "phoneAfterEmail", label: "Phone, after an email" },
  { name: "idLabel", label: "Kind of ID" },
  { name: "identificationNumber", label: "ID number or UEN" },
  { name: "nationality", label: "Nationality" },
  { name: "address", label: "Address" },
  { name: "appointmentDate", label: "Appointment date" },
  { name: "isCorporate", label: "Is a company" },
];
const fieldsOf = (person: string): PersonField[] => CONTACT_FIELDS.map(({ name, label }) => ({ key: person + "." + name, label }));

// What a repeated section can print about each entry of its list, by its own name in the text ({{director.name}}). The Insert field menu, the
// rule per person and the check on saving all read this list. A test holds it against the values the server really fills in.
export const PERSON_FIELDS: Record<SectionRepeat, readonly PersonField[]> = {
  directors: [
    { key: "director.name", label: "Name" },
    { key: "director.role", label: "Role" },
    { key: "director.idLabel", label: "Kind of ID" },
    { key: "director.identificationNumber", label: "ID number" },
    { key: "director.nationality", label: "Nationality" },
    { key: "director.address", label: "Address" },
    { key: "director.appointmentDate", label: "Appointment date" },
    { key: "director.isCorporate", label: "Is a company" },
  ],
  shareholders: [
    { key: "shareholder.name", label: "Name" },
    { key: "shareholder.idLabel", label: "Kind of ID" },
    { key: "shareholder.identificationNumber", label: "ID number or UEN" },
    { key: "shareholder.address", label: "Address" },
    { key: "shareholder.shareClass", label: "Share class" },
    { key: "shareholder.numberOfShares", label: "Number of shares" },
    { key: "shareholder.percentageHeld", label: "Percentage held" },
    { key: "shareholder.isCorporate", label: "Is a company" },
  ],
  contacts: fieldsOf("contact"),
  officers: fieldsOf("officer"),
  resolutions: [
    { key: "resolution.heading", label: "Heading" },
    { key: "resolution.wording", label: "Wording" },
  ],
  signers: fieldsOf("signer"),
  authorisedRepresentatives: fieldsOf("authorisedRepresentative"),
};
