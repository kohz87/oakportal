// Whether the form offers "save and finish later". The order: Oakportal's own saveAndContinue when it is a
// boolean; else the imported drafts.enabled when that is a boolean (an imported form follows Oakcloud); else true, so a
// form with neither key keeps working as before.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

export function readSaveAndContinue(s: unknown): boolean {
  const record = asJsonRecord(s);
  if (typeof record.saveAndContinue === "boolean") return record.saveAndContinue;
  const drafts = asJsonRecord(record.drafts);
  if (typeof drafts.enabled === "boolean") return drafts.enabled;
  return true;
}
