import { isPageOnlyValue } from "@/lib/live-doc/is-page-only-value";
import type { LiveField } from "@/lib/live-doc/live-state-schema";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";

// Where a value of a document that is not made yet came from, in words. Null for one from a firm, a contact or a service, which reads as in a made document.
export function setupSourceText(key: string, field: LiveField): string | null {
  if (isPageOnlyValue(key, field)) return "Typed on this page";
  if (field.source === "company") return "From the company’s record";
  if (field.source === "date") return "Today’s date";
  if (field.source !== "person" && field.source !== "batch") return null;
  return isCompanyDerivedKey(key) ? "Changed by you" : "Your answer";
}
