// The record fields a form answer can be mapped onto. Each key is a field the intake appliers can write (see
// src/server/intake/appliers/field-keys.ts). A mapped answer becomes one intake proposal field; nothing changes on the
// record until a person accepts it in the intake inbox.
export const MAPPING_TARGETS = [
  { key: "company.name", label: "Company name", record: "company" },
  { key: "contact.fullName", label: "Contact full name", record: "contact" },
  { key: "contact.nationality", label: "Contact nationality", record: "contact" },
  { key: "contact.fullAddress", label: "Contact address", record: "contact" },
  { key: "contact.idNumber", label: "Contact ID number", record: "contact" },
] as const;

export type MappingTarget = (typeof MAPPING_TARGETS)[number]["key"];

export const MAPPING_TARGET_KEYS: readonly MappingTarget[] = MAPPING_TARGETS.map((target) => target.key);
