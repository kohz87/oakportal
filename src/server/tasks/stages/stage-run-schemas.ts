import { z } from "zod";

const idSchema = z.string().trim().min(1).max(64);

// Starts the action of a stage (send the form, send the request, create the service, hand to Score).
export const runStageSchema = z.object({ stageId: idSchema }).strict();

// Confirming an Agent step report: the time of the report the person was shown, so text they never saw is not confirmed.
export const confirmReportSchema = z.object({ stageId: idSchema, reportedAt: z.iso.datetime() }).strict();

export const decideApprovalSchema = z.object({
  stageId: idSchema,
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(1000).nullish(),
  // "Decide as manager": a person with tasks:approve decides although someone else is the named approver. Audited.
  asManager: z.boolean().optional(),
}).strict();
