import { z } from "zod";
import { GENERATED_SORT_KEYS } from "./generated-sort-keys";
import { isTimeKey } from "@/lib/time/is-time-key";
import { formatTimeText } from "@/lib/time/format-time-text";
import { timeKeyProblem } from "@/lib/time/time-key-problem";
import { companyAnswersSchema } from "@/lib/templates/company-answers/company-answers-schema";
import { batchSectionTicksSchema, NO_SECTION_TICKS } from "@/lib/templates/sections/batch-section-ticks-schema";
import { personAnswersSchema } from "./person-answers/person-answers-schema";
import { ownAnswersSchema } from "./setup/own-answers-schema";

const id = z.string().trim().min(1).max(64);
const statusFilter = z.enum(["all", "DRAFT", "FINALIZED", "ARCHIVED"]);

export const MAX_BATCH_ITEMS = 100;

export const startGenerationBatchSchema = z.object({
  templateIds: z.array(id).min(1, "Choose at least one template.").max(20, "Choose at most 20 templates."),
  companyIds: z.array(id).min(1, "Choose at least one company.").max(25, "Choose at most 25 companies."),
  masterValues: z
    .record(z.string().trim().min(1).max(100), z.string().trim().max(5000))
    .refine((values) => Object.entries(values).every(([key, value]) => key === "resolution.items" || value.length <= 500), {
      message: "Values are at most 500 characters.",
    })
    // A time box (a key like custom.agm_time) must hold a time of day: "abc" never reaches a document as the time. The wizard checks
    // the same on the page; this covers a request that skips the page and the agent's answers.
    .superRefine((values, ctx) => {
      for (const [key, value] of Object.entries(values)) {
        const problem = timeKeyProblem(key, value);
        if (problem) ctx.addIssue({ code: "custom", path: [key], message: problem });
      }
    })
    // A time that passed the check is stored in one format ("2:30 pm"), whichever way it was typed ("2.30 p.m.", "14:30").
    .transform((values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, isTimeKey(key) && value ? formatTimeText(value) : value])))
    .default({}),
  // Answers to the Word templates' per-person questions, by company.
  personAnswers: z.record(z.string().max(64), personAnswersSchema).default({}),
  // Each company's own person and fee answers, by company then question. Agents and automations type these in masterValues instead.
  companyAnswers: companyAnswersSchema.default({}),
  // The sections ticked or unticked by a person, for the batch and for single companies. Without them rules and defaults decide.
  sections: batchSectionTicksSchema.default(NO_SECTION_TICKS),
  // The version of each template the page was showing, so the batch is made from the text the person saw. Without it, the text as it is now.
  templateVersions: z.record(id, z.number().int().min(1).max(2_147_483_647)).default({}),
  // Who each company's people sections and single pickers list, by company then section tag. Absent for agents and engagement letters.
  people: z.record(z.string().max(64), z.record(z.string().max(120), z.array(z.string().max(80)).max(200))).optional(),
  // The answers a person gave for one document only, by company then template.
  own: ownAnswersSchema.default({}),
  // True from the Generate documents page: a company nobody opened there gets the defaults its page would have shown.
  fillDefaults: z.boolean().default(false),
});

export const batchItemRefSchema = z.object({ batchId: id, itemId: id });

// shown: the document as text (its JSON), as its page showed it, when somebody opened it there. Without it the item is made from the answers alone.
export const generateBatchItemSchema = batchItemRefSchema.extend({ shown: z.string().optional() });

export const documentRefSchema = z.object({ documentId: id });

export const MAX_DOCUMENT_HTML = 400_000;

export const updateDocumentContentSchema = z.object({
  documentId: id,
  html: z.string().max(MAX_DOCUMENT_HTML, "This document is too long to save."),
  revision: z.number().int().min(0),
});

export const listGeneratedDocumentsSchema = z.object({
  status: statusFilter.default("all"),
  q: z.string().trim().max(120).default(""),
  companyId: id.optional(),
  /** Only the documents made by this generation batch. */
  batchId: id.optional(),
  /** Only these documents (a link that names one). */
  ids: z.array(id).max(20).optional(),
  /** Which page of `limit` rows; without them the newest 200 are listed. */
  page: z.number().int().min(1).max(100000).default(1),
  limit: z.number().int().min(1).max(200).default(200),
  /** A column sort of the whole list (see GENERATED_SORT_KEYS); without it the last changed come first. */
  sort: z.object({ key: z.enum(GENERATED_SORT_KEYS), dir: z.enum(["asc", "desc"]) }).optional(),
});

export const renameDocumentSchema = z.object({
  documentId: id,
  title: z.string().trim().min(1, "Give the document a name.").max(300, "Names are at most 300 characters."),
});

export const unlockDocumentSchema = z.object({
  documentId: id,
  reason: z.string().trim().min(3, "Give a reason for unlocking (at least 3 characters).").max(300),
});

export const addDocumentCommentSchema = z.object({
  documentId: id,
  content: z.string().trim().min(1, "Write a comment first.").max(1000, "Comments are at most 1,000 characters."),
});

export const setDocumentCommentStatusSchema = z.object({
  documentId: id,
  commentId: id,
  status: z.enum(["OPEN", "RESOLVED"]),
});

