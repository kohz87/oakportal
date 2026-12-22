// The respondent name settings: the questions that name each response, in the order chosen. Stored under "respondent". Blank or
// repeated keys are dropped, and at most five keys are read. Nothing here checks the keys against the form; the name builder does.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readStringList } from "@/lib/forms/read-json/read-string-list";

export interface RespondentSettings {
  nameFieldKeys: string[];
  /** Present while a renaming is unfinished: the earlier choices whose names may still be stored (empty when there were none). */
  renamingFrom?: string[][];
}

export function readRespondentSettings(s: Record<string, unknown>): RespondentSettings {
  const respondent = asJsonRecord(s.respondent);
  const readKeys = (value: unknown) => readStringList(value, { maxItems: 5, maxLength: 120, dedupe: true });
  const nameFieldKeys = readKeys(respondent.nameFieldKeys);
  if (!Array.isArray(respondent.renamingFrom)) return { nameFieldKeys };
  return { nameFieldKeys, renamingFrom: respondent.renamingFrom.map(readKeys).filter((keys) => keys.length > 0) };
}
