import { z } from "zod";

// The settings of PREPARE_DOCUMENT. templateIds holds the one template to draft (a list, so more can follow). values maps each placeholder
// key to its source text (see parsePlaceholderSource). chosenCompanyId is written only by "Choose company", after a person picked it.
export const prepareDocumentConfigSchema = z.object({
  templateIds: z.array(z.string().trim().min(1).max(64)).min(1, "Choose a template.").max(1, "Choose one template for each document step."),
  values: z.record(z.string().min(1).max(200), z.string().min(1).max(400)).default({}),
  chosenCompanyId: z.string().min(1).max(64).nullable().optional(),
});

export type PrepareDocumentConfig = z.infer<typeof prepareDocumentConfigSchema>;
