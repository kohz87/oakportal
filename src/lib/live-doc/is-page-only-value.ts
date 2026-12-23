import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import type { LiveField } from "./live-state-schema";
import { ONLY_ON_PAGE_NOTE } from "./only-on-page-note";

// Whether a value was typed in the text of one document and is no answer of a batch: over a detail of a picked person, over a record value no batch may
// change (a UEN, a contact's name), or a blank over one, because a batch without an answer prints what the record says. It belongs to that document like its wording.
export function isPageOnlyValue(key: string, field: Pick<LiveField, "source" | "sourceNote" | "value">): boolean {
  if (field.source !== "person") return false;
  return field.sourceNote === ONLY_ON_PAGE_NOTE || (isCompanyDerivedKey(key) && (recordFieldType(key) === null || field.value.trim() === ""));
}
