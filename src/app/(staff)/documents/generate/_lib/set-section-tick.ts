import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";

type OfTemplates = BatchSectionTicks["batch"];

// Sets one tick, for the whole batch or (with companyId) for one company. null takes the tick away, so the section follows its rule and
// default again; for a company, the batch. No empty lists are left behind.
export function setSectionTick(ticks: BatchSectionTicks, at: { templateId: string; sectionId: string; companyId?: string }, on: boolean | null): BatchSectionTicks {
  const change = (list: OfTemplates): OfTemplates => {
    const { [at.templateId]: own = {}, ...others } = list;
    const rest = Object.fromEntries(Object.entries(own).filter(([id]) => id !== at.sectionId));
    const next = on === null ? rest : { ...rest, [at.sectionId]: on };
    return Object.keys(next).length > 0 ? { ...others, [at.templateId]: next } : others;
  };
  if (at.companyId === undefined) return { ...ticks, batch: change(ticks.batch) };
  const { [at.companyId]: company = {}, ...others } = ticks.companies;
  const next = change(company);
  return { ...ticks, companies: Object.keys(next).length > 0 ? { ...others, [at.companyId]: next } : others };
}
