import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

export type PersonField = { key: string; label: string };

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
  contacts: [
    { key: "contact.name", label: "Name" },
    { key: "contact.role", label: "Role" },
    { key: "contact.email", label: "Email" },
    { key: "contact.phone", label: "Phone" },
    { key: "contact.phoneAfterEmail", label: "Phone, after an email" },
    { key: "contact.idLabel", label: "Kind of ID" },
    { key: "contact.identificationNumber", label: "ID number or UEN" },
    { key: "contact.nationality", label: "Nationality" },
    { key: "contact.address", label: "Address" },
    { key: "contact.appointmentDate", label: "Appointment date" },
    { key: "contact.isCorporate", label: "Is a company" },
  ],
  resolutions: [
    { key: "resolution.heading", label: "Heading" },
    { key: "resolution.wording", label: "Wording" },
  ],
};
