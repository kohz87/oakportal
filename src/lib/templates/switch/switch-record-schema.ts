import { z } from "zod";

// What the version kept when a template took a Word template's place remembers (reason "switched_on"): the preset rows and automation steps
// that already named it before, which stay on it when somebody goes back.
export const switchRecordSchema = z.object({
  wordTemplateId: z.string(),
  kept: z.object({ presetItems: z.array(z.string()), steps: z.array(z.string()) }),
});

export type SwitchRecord = z.infer<typeof switchRecordSchema>;
