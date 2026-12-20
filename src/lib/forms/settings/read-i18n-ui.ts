// The ui text translations of one locale (Oakcloud parseI18nUiTranslations). Keys are trimmed and a blank or "__proto__" key
// is dropped; each text is trimmed and cut at 240, and blank text is dropped.
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

export function readI18nUi(raw: unknown): Record<string, string> {
  const ui: Record<string, string> = {};
  for (const [rawKey, rawText] of Object.entries(asJsonRecord(raw))) {
    const key = rawKey.trim();
    if (key === "" || key === "__proto__") continue;
    const text = readText(rawText, 240);
    if (text !== null) ui[key] = text;
  }
  return ui;
}
