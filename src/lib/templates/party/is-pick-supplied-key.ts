const SUPPLIED_FIELDS = ["name", "role", "email", "phone", "phoneAfterEmail", "address", "identificationNumber", "idLabel", "isCorporate", "nationality", "appointmentDate"];

// True for a value a picked person supplies: selectedContact.name, selectedDirector.email and so on. These are not asked as shared values.
// Other selected* fields (a signature, say) stay shared values.
export function isPickSuppliedKey(key: string): boolean {
  const match = /^selected(Contact|Director|Shareholder)\.(.+)$/.exec(key);
  return match !== null && SUPPLIED_FIELDS.includes(match[2] ?? "");
}
