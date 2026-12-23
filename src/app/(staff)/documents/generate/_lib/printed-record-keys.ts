import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { WizardTemplate } from "./wizard-types";

// The record fields a template prints somewhere, whatever sections are on. One that only a section's rule reads is not among them.
export function printedRecordKeys({ uses, placeholderKeys, recordKeys = [] }: Pick<WizardTemplate, "uses" | "placeholderKeys" | "recordKeys">): string[] {
  const printed = uses ? uses.filter((use) => use.always || use.sections.length > 0).map((use) => use.key) : placeholderKeys;
  return [...recordKeys, ...printed.filter(isCompanyDerivedKey)];
}
