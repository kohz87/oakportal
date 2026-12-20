// The translations of every locale (Oakcloud parseI18nTranslations). A locale key that does not canonicalise is dropped. A
// locale keeps its form title (cut at 120) and description (2000), its fields and its ui texts; a locale with none of these
// left is dropped.
import type { I18nLocaleTranslation } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";
import { readI18nFieldTranslations } from "@/lib/forms/settings/read-i18n-field-translations";
import { readI18nUi } from "@/lib/forms/settings/read-i18n-ui";
import { readLocaleCode } from "@/lib/forms/settings/read-locale-code";

export function readI18nTranslations(raw: unknown): Record<string, I18nLocaleTranslation> {
  const translations: Record<string, I18nLocaleTranslation> = {};
  for (const [rawLocale, rawTranslation] of Object.entries(asJsonRecord(raw))) {
    const locale = readLocaleCode(rawLocale);
    if (locale === null) continue;
    const item = asJsonRecord(rawTranslation);
    const form = asJsonRecord(item.form);
    const translation: I18nLocaleTranslation = {
      form: {},
      fields: readI18nFieldTranslations(item.fields),
      ui: readI18nUi(item.ui),
    };
    const title = readText(form.title, 120);
    const description = readText(form.description, 2000);
    if (title !== null) translation.form.title = title;
    if (description !== null) translation.form.description = description;
    const hasForm = Object.keys(translation.form).length > 0;
    const hasFields = Object.keys(translation.fields).length > 0;
    const hasUi = Object.keys(translation.ui).length > 0;
    if (hasForm || hasFields || hasUi) translations[locale] = translation;
  }
  return translations;
}
