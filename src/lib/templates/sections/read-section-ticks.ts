import type { SectionTicks } from "./decide-sections";
import { sectionIdSchema } from "./oak-node-schemas";

// The ticks in a preview link (section-ticks-query.ts). What is not a section id is left out; an id the template does not have changes nothing.
export function readSectionTicks(params: URLSearchParams): SectionTicks {
  const pick = (name: string, on: boolean) => params.getAll(name).filter((id) => sectionIdSchema.safeParse(id).success).map((id) => [id, on] as const);
  return Object.fromEntries([...pick("off", false), ...pick("on", true)]);
}
