// The options list of one field translation: the first 500 entries, each read by readI18nOption. Anything that is not a list
// gives an empty list.
import type { I18nOptionTranslation } from "@/lib/forms/settings/form-settings";
import { readI18nOption } from "@/lib/forms/settings/read-i18n-option";

export function readI18nOptionList(raw: unknown): I18nOptionTranslation[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 500).map((entry) => readI18nOption(entry));
}
