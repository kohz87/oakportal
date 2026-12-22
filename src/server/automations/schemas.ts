import { z } from "zod";
import { AUTOMATION_ACTION_TYPES, AUTOMATION_TRIGGERS } from "./automation-kinds";

export const idSchema = z.string().trim().min(1).max(64);
export const automationNameSchema = z
  .string()
  .trim()
  .min(1, "Give the automation a name.")
  .max(200, "The name can be at most 200 characters.");

export const createAutomationSchema = z
  .object({
    name: automationNameSchema,
    trigger: z.enum(AUTOMATION_TRIGGERS),
    formId: idSchema.nullable().optional(),
  })
  .strict();

// One step as the builder sends it. The config is checked for its action type by parseStepConfig.
export const stepDraftSchema = z
  .object({
    actionType: z.enum(AUTOMATION_ACTION_TYPES),
    config: z.record(z.string(), z.unknown()),
  })
  .strict();

// The whole automation as the builder saves it. conditions is the form builder's condition model ({} or groups).
export const automationDraftSchema = z
  .object({
    name: automationNameSchema,
    description: z.string().trim().max(2000).nullable().optional(),
    trigger: z.enum(AUTOMATION_TRIGGERS),
    formId: idSchema.nullable(),
    conditions: z.unknown(),
    steps: z.array(stepDraftSchema).max(20, "An automation can have at most 20 steps."),
  })
  .strict();

export const automationIdSchema = z.object({ automationId: idSchema }).strict();
export const retryStepSchema = z.object({ stepRunId: idSchema, confirmed: z.boolean().optional() }).strict();
export const dismissStepSchema = z
  .object({
    stepRunId: idSchema,
    note: z.string().trim().min(1, "Write a short note saying why this step is being dismissed.").max(2000),
  })
  .strict();
export const submissionIdSchema = z.object({ submissionId: idSchema }).strict();
export const dryRunSchema = z.object({ automationId: idSchema, submissionId: idSchema }).strict();

export const listAutomationsSchema = z
  .object({
    filter: z.enum(["all", "on", "attention", "archived"]).optional(),
    formId: idSchema.optional(),
  })
  .strict();

export const runsListSchema = z
  .object({
    automationId: idSchema,
    outcome: z.enum(["all", "done", "skipped", "attention", "dismissed", "running"]).optional(),
    since: z.iso.date("Use a real date as YYYY-MM-DD.").optional(),
    /** Which page of `limit` runs, from 1. */
    page: z.number().int().min(1).max(100000).default(1),
    limit: z.number().int().min(1).max(200).default(100),
  })
  .strict();

// The save call: the automation to change and its whole draft.
export const saveAutomationSchema = automationIdSchema.extend(automationDraftSchema.shape).strict();

export const formIdSchema = z.object({ formId: idSchema }).strict();
export const runIdSchema = z.object({ runId: idSchema }).strict();
