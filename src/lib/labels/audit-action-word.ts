// The one-word upper-case verb the audit pills show (mockup: UPDATE, CREATE, SENT, VIEW): the last word of the action
// key, so COMPANY_OFFICER_ADDED reads ADDED and VIEW stays VIEW.
export function auditActionWord(action: string): string {
  const words = action.split("_").filter(Boolean);
  return (words[words.length - 1] ?? action).toUpperCase();
}
