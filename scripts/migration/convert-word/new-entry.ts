import type { ConvertEntry } from "./convert-report-types";

// The report entry of one Word template, with nothing to say beyond what is given.
export function newEntry<O extends ConvertEntry["outcome"]>(wordTemplateId: string, outcome: O, more: Partial<Omit<ConvertEntry, "wordTemplateId" | "outcome">> = {}): ConvertEntry & { outcome: O } {
  return { wordTemplateId, madeTemplateId: null, codes: [], notes: [], differs: [], warnings: [], ...more, outcome };
}
