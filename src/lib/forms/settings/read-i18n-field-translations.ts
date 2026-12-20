// The field translations of one locale (Oakcloud parseI18nFieldTranslations). Field keys are trimmed; blank and "__proto__"
// keys are dropped. Each field keeps its label (cut at 1000), placeholder (500), subtext (10000), helpText (2000) and options
// (readI18nOptionList) when they have something; a field with nothing left is dropped.
import type { I18nFieldTranslation } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";
import { readI18nOptionList } from "@/lib/forms/settings/read-i18n-option-list";

export function readI18nFieldTranslations(raw: unknown): Record<string, I18nFieldTranslation> {
  const fields: Record<string, I18nFieldTranslation> = {};
  for (const [rawKey, rawField] of Object.entries(asJsonRecord(raw))) {
    const key = rawKey.trim();
    if (key === "" || key === "__proto__") continue;
    const item = asJsonRecord(rawField);
    const translation: I18nFieldTranslation = {};
    const label = readText(item.label, 1000);
    const placeholder = readText(item.placeholder, 500);
    const subtext = readText(item.subtext, 10000);
    const helpText = readText(item.helpText, 2000);
    const options = readI18nOptionList(item.options);
    if (label !== null) translation.label = label;
    if (placeholder !== null) translation.placeholder = placeholder;
    if (subtext !== null) translation.subtext = subtext;
    if (helpText !== null) translation.helpText = helpText;
    if (options.length > 0) translation.options = options;
    if (Object.keys(translation).length > 0) fields[key] = translation;
  }
  return fields;
}
