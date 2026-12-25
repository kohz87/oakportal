import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import type { WizardTemplate } from "./wizard-types";

// The ticks that still mean something: for a chosen company, a chosen template, and a section it still has that is not required. The server
// refuses any other but for a part of a resolution, so they are dropped when a draft is opened and before the batch is sent. A template whose sections are not known here keeps its ticks.
export function validSectionTicks(ticks: BatchSectionTicks, templates: readonly Pick<WizardTemplate, "id" | "sections">[], companyIds: readonly string[]): BatchSectionTicks {
  const clean = (list: BatchSectionTicks["batch"]): BatchSectionTicks["batch"] =>
    Object.fromEntries(
      templates.flatMap(({ id, sections }) => {
        const kept = Object.entries(Object.hasOwn(list, id) ? (list[id] ?? {}) : {}).filter(([sectionId]) => !sections || isResolutionSection(sectionId) || sections.some(({ attrs }) => attrs.id === sectionId && attrs.use !== "required"));
        return kept.length > 0 ? [[id, Object.fromEntries(kept)]] : [];
      }),
    );
  const companies = Object.entries(ticks.companies).flatMap(([id, list]) => {
    const kept = companyIds.includes(id) ? clean(list) : {};
    return Object.keys(kept).length > 0 ? [[id, kept] as const] : [];
  });
  return { batch: clean(ticks.batch), companies: Object.fromEntries(companies) };
}
