import { z } from "zod";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import { sectionIdSchema } from "@/lib/templates/sections/oak-node-schemas";

const STORED = z.object({ sections: z.array(z.object({ id: sectionIdSchema, on: z.boolean() })) });

// Which sections were on when a batch item was started (configuration.sections). Empty for an item from before sections, and for damaged data:
// rules and defaults then decide.
export function readItemSections(configuration: unknown): SectionTicks {
  const parsed = STORED.safeParse(configuration);
  return parsed.success ? Object.fromEntries(parsed.data.sections.map(({ id, on }) => [id, on])) : {};
}
