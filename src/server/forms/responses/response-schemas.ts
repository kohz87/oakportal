import { z } from "zod";
import { REVIEW_STATUSES } from "./review-status";
import { RESPONSE_STATUS_FILTERS } from "./response-filter";

const idField = z.string().trim().min(1).max(64);
const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullish();
const tagList = z.array(z.string().trim().max(48)).max(20);
const reason = z.string().trim().min(3, "Give a reason of at least 3 characters.").max(300);

// The filter words of the responses list, shared by the list, the export and the bulk actions.
const filterFields = {
  status: z.enum(RESPONSE_STATUS_FILTERS).default("all"),
  q: z.string().trim().max(120).default(""),
  tags: tagList.default([]),
  notTags: tagList.default([]),
  from: dayKey,
  to: dayKey,
};

export const listSubmissionsSchema = z.object({
  formId: idField,
  ...filterFields,
  page: z.number().int().min(1).default(1),
  pageSize: z.union([z.literal(8), z.literal(25), z.literal(50), z.literal(100), z.literal(200)]).default(50),
});

export const setReviewStatusSchema = z.object({
  formId: idField,
  submissionId: idField,
  status: z.enum(REVIEW_STATUSES),
});

export const setTagsSchema = z.object({
  formId: idField,
  submissionId: idField,
  tags: z.array(z.string().max(200)).max(20),
});

export const deleteResponseSchema = z.object({
  formId: idField,
  submissionId: idField,
  reason,
});

export const deleteResponsesSchema = z.object({
  formId: idField,
  submissionIds: z.array(idField).min(1).max(200),
  reason,
});

export const deleteAttachmentSchema = z.object({
  formId: idField,
  submissionId: idField,
  uploadId: idField,
  reason,
});

export const exportResponsesSchema = z.object({
  formId: idField,
  scope: z.enum(["all", "filtered", "selected"]),
  ...filterFields,
  ids: z.array(idField).max(200).default([]),
  includeDrafts: z.boolean().default(false),
});
