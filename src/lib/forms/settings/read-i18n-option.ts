// One option translation (Oakcloud normalizeI18nOptionList). A text is trimmed and cut at 5000, and kept even when blank.
// An object gives its label (cut at 5000) and bodyHtml (cut at 10000) when they have text. Anything else reads as "", so
// the list keeps the index of each option.
import type { I18nOptionTranslation } from "@/lib/forms/settings/form-settings";
import { readText } from "@/lib/forms/read-json/read-text";

export function readI18nOption(raw: unknown): I18nOptionTranslation {
  if (typeof raw === "string") return raw.trim().slice(0, 5000);
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return "";
  const item = raw as Record<string, unknown>;
  const label = readText(item.label, 5000);
  const bodyHtml = readText(item.bodyHtml, 10000);
  return {
    ...(label !== null ? { label } : {}),
    ...(bodyHtml !== null ? { bodyHtml } : {}),
  };
}
