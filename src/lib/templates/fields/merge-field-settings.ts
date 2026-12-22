import { OPTION_TYPES, type FieldChoice, type FieldType } from "./field-spec";
import { parseFieldChoices } from "./parse-field-choices";
import { settingMatchesEntry } from "./setting-matches-entry";
import { storeFieldChoices } from "./store-field-choices";

export type FieldSetting = { key: string; valueType: FieldType | null; options: readonly (string | FieldChoice)[]; documentYear?: boolean };

// The template's definitions with the Oakportal field types written in. A set type replaces the entry's valueType; a choice, person or fee
// keeps its options with their labels, any other type drops them. Clearing a type (null) removes it and the options stored with it; imported options stay until a
// type is set. documentYear marks the question that holds the document's financial year (false takes the mark off). Entries that are not named are left as they are, and a key with no entry gets one. Every other property is kept.
export function mergeFieldSettings(placeholders: unknown, settings: readonly FieldSetting[]): unknown[] {
  const entries: unknown[] = Array.isArray(placeholders) ? [...placeholders] : [];
  for (const setting of settings) {
    const options = storeFieldChoices(parseFieldChoices(setting.options));
    const index = entries.findIndex((entry) => settingMatchesEntry(entry, setting.key));
    if (index === -1) {
      if (setting.valueType || setting.options.length > 0 || setting.documentYear) {
        entries.push({ key: setting.key, valueType: setting.valueType, options, ...(setting.documentYear ? { documentYear: true } : {}) });
      }
      continue;
    }
    const current = entries[index];
    const record: Record<string, unknown> = typeof current === "string" ? { key: current.trim() } : { ...(current as Record<string, unknown>) };
    if (setting.valueType) {
      record.valueType = setting.valueType;
      if (OPTION_TYPES.includes(setting.valueType)) record.options = options;
      else delete record.options;
    } else if (record.valueType !== undefined) {
      delete record.valueType;
      delete record.options;
    }
    if (setting.documentYear) record.documentYear = true;
    else if (setting.documentYear === false) delete record.documentYear;
    entries[index] = record;
  }
  return entries;
}
