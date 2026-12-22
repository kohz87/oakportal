import { z } from "zod";
import { SECTION_DECIDERS, type SectionDecider } from "@/lib/live-doc/live-state-schema";
import { sectionIdSchema } from "@/lib/templates/sections/oak-node-schemas";

const STORED = z.object({ sections: z.array(z.object({ id: sectionIdSchema, by: z.enum(SECTION_DECIDERS) })) });

// What decided each section when a batch item was started (configuration.sections). Empty for an item from before sections.
export function readItemDeciders(configuration: unknown): Readonly<Record<string, SectionDecider>> {
  const parsed = STORED.safeParse(configuration);
  return parsed.success ? Object.fromEntries(parsed.data.sections.map(({ id, by }) => [id, by])) : {};
}
