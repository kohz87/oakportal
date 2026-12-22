import { z } from "zod";

// The settings of START_TASK. pipelineId is a pipeline with a published version; its newest one is read when the step runs. titleTemplate may be empty (the pipeline's
// name is used). ownerUserId is left out to use the automation's owner. chosenCompanyId is written only by "Choose company".
export const startTaskConfigSchema = z.object({
  pipelineId: z.string().trim().min(1, "Choose a pipeline.").max(64),
  titleTemplate: z.string().max(300).default(""),
  ownerUserId: z.string().trim().min(1).max(64).nullable().optional(),
  dueInDays: z.number().int().min(0).max(365).nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  chosenCompanyId: z.string().min(1).max(64).nullable().optional(),
});

export type StartTaskConfig = z.infer<typeof startTaskConfigSchema>;
