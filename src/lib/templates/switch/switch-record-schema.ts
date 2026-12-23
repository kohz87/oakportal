import { z } from "zod";

// What the version kept when a template took a Word template's place remembers (reason "switched_on"): the preset rows and automation steps
// that already named it before, which stay on it when somebody goes back.
// approved: the codes of what a person allowed although it held the version, when the script switched it (scripts/migration/convert-word). A switch on screen has none.
// wordVersion: the version of the Word template it was given for. It counts for no other, and an approval without one counts for none.
export const switchRecordSchema = z.object({
  wordTemplateId: z.string(),
  kept: z.object({ presetItems: z.array(z.string()), steps: z.array(z.string()) }),
  approved: z.array(z.string()).optional(),
  wordVersion: z.int().optional(),
});

export type SwitchRecord = z.infer<typeof switchRecordSchema>;
