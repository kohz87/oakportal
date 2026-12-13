// Offices that a firm often holds. An officer in one, with no ID type, may not be a person.
export function isOftenFirmRole(role: string): boolean {
  return ["AUDITOR", "LIQUIDATOR", "RECEIVER", "JUDICIAL_MANAGER"].includes(role);
}
