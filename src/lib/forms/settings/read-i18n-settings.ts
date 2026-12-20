// The i18n settings (Oakcloud parseFormI18nSettings). defaultLocale is canonical, else "en". enabledLocales always starts with
// the default, then the other enabled locales in stored order, then every translated locale (Oakcloud
// puts a default missing from the list last). allowLocaleSwitch is on unless stored false.
import type { I18nSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readI18nTranslations } from "@/lib/forms/settings/read-i18n-translations";
import { readLocaleCode } from "@/lib/forms/settings/read-locale-code";

const FALLBACK_LOCALE = "en";

export function readI18nSettings(s: unknown): I18nSettings {
  const i18n = asJsonRecord(asJsonRecord(s).i18n);
  const defaultLocale = readLocaleCode(i18n.defaultLocale) ?? FALLBACK_LOCALE;
  const translations = readI18nTranslations(i18n.translations);
  const listed: unknown[] = Array.isArray(i18n.enabledLocales) ? i18n.enabledLocales : [];
  const candidates: Array<string | null> = [...listed.map((item) => readLocaleCode(item)), ...Object.keys(translations)];
  const enabledLocales = [defaultLocale];
  for (const code of candidates) {
    if (code !== null && !enabledLocales.includes(code)) enabledLocales.push(code);
  }
  return {
    defaultLocale,
    enabledLocales,
    allowLocaleSwitch: i18n.allowLocaleSwitch !== false,
    translations,
  };
}
