import { z } from "zod";

export const ACTION_TYPES = [
  "MANUAL",
  "COMPANY_PROFILE",
  "FORM_REQUEST",
  "DOCUMENT_REQUEST",
  "APPROVAL",
  "DOCUMENT_GENERATION",
  "ESIGNING",
  "CREATE_SERVICE",
  "WAIT_UNTIL",
  "AGENT_STEP",
] as const;
export const OUTCOME_TYPES = ["COMPANY", "GENERATED_DOCUMENT", "ESIGNING_ENVELOPE"] as const;

export const idSchema = z.string().trim().min(1).max(64);
const nameSchema = z.string().trim().min(1).max(200);
const descriptionSchema = z.string().trim().max(2000);

const checklistItemSchema = z.object({ label: z.string().trim().min(1).max(300) }).strict();
const branchSchema = z.object({ outcomeType: z.enum(OUTCOME_TYPES), goToStageId: idSchema }).strict();
const baseConfigShape = {
  checklistItems: z.array(checklistItemSchema).max(50).optional(),
  branches: z.array(branchSchema).max(10).optional(),
};

// A real calendar day as YYYY-MM-DD (2026-13-45 and 2026-02-30 are refused).
const dayKeySchema = z.iso.date("Use a real date as YYYY-MM-DD.");

// Settings allowed per stage action type. Anything else is rejected. Every setting is optional so a bare stage (one
// added by a chip) saves; publishing checks that the settings a type needs are filled in and exist.
// Wait until a date: a fixed date, or the due date of the task (or its deadline) moved by offsetDays.
export const stageConfigSchemas = {
  MANUAL: z.object(baseConfigShape).strict(),
  COMPANY_PROFILE: z.object({ ...baseConfigShape, allowCreate: z.boolean().optional() }).strict(),
  DOCUMENT_GENERATION: z.object({ ...baseConfigShape, templateIds: z.array(idSchema).min(1).max(20).optional() }).strict(),
  ESIGNING: z.object({
    ...baseConfigShape,
    signingOrder: z.enum(["PARALLEL", "SEQUENTIAL", "MIXED"]).optional(),
    expiresInDays: z.number().int().positive().max(365).optional(),
  }).strict(),
  FORM_REQUEST: z.object({ ...baseConfigShape, formId: idSchema.optional() }).strict(),
  DOCUMENT_REQUEST: z.object({
    ...baseConfigShape,
    items: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
    message: z.string().trim().max(2000).optional(),
  }).strict(),
  APPROVAL: z.object({ ...baseConfigShape, approverUserId: idSchema.optional(), approverRoleId: idSchema.optional() }).strict(),
  CREATE_SERVICE: z.object({ ...baseConfigShape, serviceVariantId: idSchema.optional() }).strict(),
  WAIT_UNTIL: z.object({
    ...baseConfigShape,
    mode: z.enum(["DATE", "DUE_DATE"]).optional(),
    date: dayKeySchema.optional(),
    offsetDays: z.number().int().min(-365).max(365).optional(),
  }).strict(),
  AGENT_STEP: z.object({ ...baseConfigShape, instruction: z.string().trim().max(500).optional() }).strict(),
};

export const stageInputSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.nullable().optional(),
  actionType: z.enum(ACTION_TYPES),
  icon: z.string().trim().min(1).max(100).optional(),
  isRequired: z.boolean().optional(),
  // Time limit in days for this stage; null or absent means no limit. The pipeline chart turns red when the average passes it.
  limitDays: z.number().int().min(1, "The limit is at least 1 day.").max(365, "The limit is at most 365 days.").nullable().optional(),
  actionConfig: z.record(z.string(), z.unknown()).optional(),
}).strict();

export const pipelineListSchema = z.object({
  search: z.string().trim().max(200).optional(),
  // true lists the archived pipelines instead of the live ones.
  archived: z.boolean().optional(),
}).strict();
export const createPipelineSchema = z.object({
  name: nameSchema,
  description: descriptionSchema.nullable().optional(),
}).strict();
export const pipelineIdSchema = z.object({ pipelineId: idSchema }).strict();
export const versionIdSchema = z.object({ versionId: idSchema }).strict();
export const addStageSchema = z.object({ versionId: idSchema, stage: stageInputSchema }).strict();
export const updateStageSchema = z.object({
  stageId: idSchema,
  patch: stageInputSchema.partial().refine((value) => Object.keys(value).length > 0, "Nothing to change."),
}).strict();
export const reorderStagesSchema = z.object({
  versionId: idSchema,
  stageIds: z.array(idSchema).min(1).max(100),
}).strict();
export const stageIdSchema = z.object({ stageId: idSchema }).strict();
