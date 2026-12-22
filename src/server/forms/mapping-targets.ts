// The record fields a form answer can be mapped onto. Each key is a field the intake appliers can write (see
// src/server/intake/appliers/field-keys.ts). A mapped answer becomes one intake proposal field; nothing changes on the
// record until a person accepts it in the intake inbox. New contacts are proposed by automations, not mapped here.
export const MAPPING_TARGETS = [
  { key: "company.name", label: "Company name", record: "company" },
  { key: "company.displayAlias", label: "Company short name", record: "company" },
  { key: "company.entityType", label: "Company entity type", record: "company" },
  { key: "company.status", label: "Company status", record: "company" },
  { key: "company.riskRating", label: "Company risk rating", record: "company" },
  { key: "company.primarySsicCode", label: "Company main industry code", record: "company" },
  { key: "company.primarySsicDescription", label: "Company main industry description", record: "company" },
  { key: "company.secondarySsicCode", label: "Company second industry code", record: "company" },
  { key: "company.secondarySsicDescription", label: "Company second industry description", record: "company" },
  { key: "company.financialYearEndDay", label: "Company financial year end day", record: "company" },
  { key: "company.financialYearEndMonth", label: "Company financial year end month", record: "company" },
  { key: "company.incorporationDate", label: "Company incorporation date", record: "company" },
  { key: "company.registrationDate", label: "Company registration date", record: "company" },
  { key: "company.lastAgmDate", label: "Company last AGM date", record: "company" },
  { key: "company.lastArFiledDate", label: "Company last annual return filed", record: "company" },
  { key: "company.accountsDueDate", label: "Company accounts due date", record: "company" },
  { key: "company.isGstRegistered", label: "Company GST registered", record: "company" },
  { key: "company.gstRegistrationNumber", label: "Company GST registration number", record: "company" },
  { key: "company.gstRegistrationDate", label: "Company GST registration date", record: "company" },
  { key: "company.isRegisteredCharity", label: "Company registered charity", record: "company" },
  { key: "company.charityUEN", label: "Company charity UEN", record: "company" },
  { key: "contact.fullName", label: "Contact full name", record: "contact" },
  { key: "contact.firstName", label: "Contact first name", record: "contact" },
  { key: "contact.lastName", label: "Contact last name", record: "contact" },
  { key: "contact.alias", label: "Contact other name", record: "contact" },
  { key: "contact.contactType", label: "Contact type", record: "contact" },
  { key: "contact.nationality", label: "Contact nationality", record: "contact" },
  { key: "contact.dateOfBirth", label: "Contact date of birth", record: "contact" },
  { key: "contact.gender", label: "Contact gender", record: "contact" },
  { key: "contact.corporateName", label: "Contact corporate name", record: "contact" },
  { key: "contact.corporateUen", label: "Contact corporate UEN", record: "contact" },
  { key: "contact.fullAddress", label: "Contact address", record: "contact" },
  { key: "contact.identificationType", label: "Contact ID type", record: "contact" },
  { key: "contact.idNumber", label: "Contact ID number", record: "contact" },
] as const;

export type MappingTarget = (typeof MAPPING_TARGETS)[number]["key"];

export const MAPPING_TARGET_KEYS: readonly MappingTarget[] = MAPPING_TARGETS.map((target) => target.key);
