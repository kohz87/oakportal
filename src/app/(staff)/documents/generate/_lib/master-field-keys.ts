import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";

// Placeholder keys the batch has to fill in: those the company record does not supply, across the chosen templates.
export function masterFieldKeys(templates: readonly { placeholderKeys: readonly string[] }[]): string[] {
  const keys = new Set<string>();
  for (const template of templates) {
    for (const key of template.placeholderKeys) {
      if (!isCompanyDerivedKey(key)) keys.add(key);
    }
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}

