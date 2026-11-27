import { z } from "zod";

const idSchema = z.string().trim().min(1).max(64);

// Starts the action of a stage (send the form, send the request, create the service, hand to Score).
export const runStageSchema = z.object({ stageId: idSchema }).strict();

export const decideApprovalSchema = z.object({
  stageId: idSchema,
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(1000).nullish(),
}).strict();
