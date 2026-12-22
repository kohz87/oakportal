import type { ResponseLinks } from "./lock-response-link";

// The audit line for a link change, in plain words: one clause per side that changed. It names no record, because the
// response's History card is shown to people who may not view companies or contacts.
export function responseLinkSummary(before: ResponseLinks, after: ResponseLinks): string {
  const clauses: string[] = [];
  if (after.companyId !== before.companyId) {
    clauses.push(after.companyId ? "Linked the response to a company" : "Removed the company link from the response");
  }
  if (after.contactId !== before.contactId) {
    clauses.push(after.contactId ? "Linked the response to a contact" : "Removed the contact link from the response");
  }
  return clauses.join("; ") || "Changed the links on a form response";
}
