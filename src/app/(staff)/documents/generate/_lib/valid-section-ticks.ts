import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import type { WizardTemplate } from "./wizard-types";

// The ticks that still mean something when a draft is opened: for a chosen company and a chosen template, and not for a section that is always on by now. One for a section its template does not have
// any more stays: the server says so by name, and drops it or stops the document (check-section-ticks.ts), so that nothing goes away in silence.
export function validSectionTicks(ticks: BatchSectionTicks, templates: readonly Pick<WizardTemplate, "id" | "sections">[], companyIds: readonly string[]): BatchSectionTicks {
  const clean = (list: BatchSectionTicks["batch"]): BatchSectionTicks["batch"] =>
    Object.fromEntries(
      templates.flatMap(({ id, sections }) => {
        const kept = Object.entries(Object.hasOwn(list, id) ? (list[id] ?? {}) : {}).filter(([sectionId]) => !sections?.some(({ attrs }) => attrs.id === sectionId && attrs.use === "required"));
        return kept.length > 0 ? [[id, Object.fromEntries(kept)]] : [];
      }),
    );
  const companies = Object.entries(ticks.companies).flatMap(([id, list]) => {
    const kept = companyIds.includes(id) ? clean(list) : {};
    return Object.keys(kept).length > 0 ? [[id, kept] as const] : [];
  });
  return { batch: clean(ticks.batch), companies: Object.fromEntries(companies) };
}
