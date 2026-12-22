// The only fields an automation may write without a person. Each one is nullable (a blank value means nothing is on file) and has a live
// reader in loadLiveFieldValues, so the value on the record is read again just before the write. Each key is also in CONTACT_FIELD_KEYS or
// COMPANY_PROFILE_KEYS (auto-apply-keys.test.ts checks it). Never in this list: the ID number and ID type, company name, status and risk, the
// incorporation date and year end (changing them moves financial periods and deadlines),
// anything newContact., newCompany., vault.request., envelope. or service., and every key without a live reader.
export const AUTO_APPLY_KEYS: readonly string[] = [
  "contact.nationality",
  "contact.fullAddress",
  "company.primarySsicCode",
  "company.primarySsicDescription",
  "company.registrationDate",
];

// "off" writes nothing automatically. "fill_blank" fills the allowlisted fields that are blank and leaves the rest for a person.
export const AUTO_APPLY_MODES = ["off", "fill_blank"] as const;
export type AutoApplyMode = (typeof AUTO_APPLY_MODES)[number];
