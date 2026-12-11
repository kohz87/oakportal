import { z } from "zod";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { taskSortSchema } from "./task-sort-keys";

const TASK_STATUSES = ["NOT_STARTED", "IN_PROGRESS", "PAUSED", "WAITING_ON_CLIENT", "FAILED", "COMPLETED", "CANCELLED"] as const;
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
const QUICK_FILTERS = ["mine", "dueThisWeek", "waitingOnClient", "overdue"] as const;
const OUTCOMES = ["COMPANY", "GENERATED_DOCUMENT", "ESIGNING_ENVELOPE"] as const;

const idSchema = z.string().trim().min(1).max(64);
const dateOnlySchema = z.iso.date().transform((day) => dayKeyToDbDate(day));
const descriptionSchema = z.string().trim().max(5000);

export const taskIdSchema = z.object({ taskId: idSchema }).strict();

// Cancelling needs a reason: it is kept in the audit history, so the next person can see why the work stopped.
export const cancelTaskSchema = z
  .object({ taskId: idSchema, reason: z.string().trim().min(1, "Say why you are cancelling this task.").max(500) })
  .strict();

export const failTaskSchema = z
  .object({ taskId: idSchema, reason: z.string().trim().min(1, "Say why it failed.").max(500) })
  .strict();

export const createTaskSchema = z.object({
  // Left out or empty, the service names the task "Pipeline - Company".
  title: z.string().trim().max(300).optional(),
  description: descriptionSchema.nullable().optional(),
  companyId: idSchema.nullable().optional(),
  ownerId: idSchema.nullable().optional(),
  dueDate: dateOnlySchema.nullable().optional(),
  priority: z.enum(PRIORITIES).optional(),
  // The deadline this task works on (same workspace; same company when the task has one).
  deadlineOccurrenceId: idSchema.nullable().optional(),
  // Without a version the task goes into the hand-started (ad hoc) pipeline.
  pipelineVersionId: idSchema.optional(),
  // A task for no company has to be chosen on purpose: without a company, this must be true ("Internal task").
  internal: z.boolean().optional(),
}).strict().refine((value) => Boolean(value.companyId) || value.internal === true, {
  message: "Choose a company, or make this an internal task (no company).",
  path: ["companyId"],
});

export const updateTaskSchema = z.object({
  taskId: idSchema,
  title: z.string().trim().min(1).max(300).optional(),
  description: descriptionSchema.nullable().optional(),
  companyId: idSchema.nullable().optional(),
  ownerId: idSchema.nullable().optional(),
  dueDate: dateOnlySchema.nullable().optional(),
  priority: z.enum(PRIORITIES).optional(),
  deadlineOccurrenceId: idSchema.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 1, "Nothing to change.");

export const listTasksSchema = z.object({
  status: z.enum(TASK_STATUSES).optional(),
  companyId: idSchema.optional(),
  ownerId: idSchema.optional(),
  pipelineId: idSchema.optional(),
  quick: z.enum(QUICK_FILTERS).optional(),
  search: z.string().trim().max(200).optional(),
  dueFrom: dateOnlySchema.optional(),
  dueTo: dateOnlySchema.optional(),
  // Leaves cancelled tasks out unless a status is asked for (the "All" view of the tasks table). Off by default so other callers see every task.
  hideCancelled: z.boolean().optional(),
  // Only tasks still to do (not completed or cancelled), unless a status is asked for.
  open: z.boolean().optional(),
  sort: taskSortSchema.optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(200).default(50),
}).strict();

export const taskCountsSchema = z.object({ companyId: idSchema.optional() }).strict();

export const outcomeSchema = z.object({
  type: z.enum(OUTCOMES),
  companyId: idSchema.optional(),
  generatedDocumentId: idSchema.optional(),
  esigningEnvelopeId: idSchema.optional(),
}).strict();

export const completeStageSchema = z.object({
  stageId: idSchema,
  outcome: outcomeSchema.optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
}).strict();

export const tickChecklistSchema = z.object({
  checklistItemId: idSchema,
  isCompleted: z.boolean(),
}).strict();
