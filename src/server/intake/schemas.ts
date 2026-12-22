import { z } from "zod";
import { bizfileModelChoiceSchema } from "./extraction/bizfile-model-choice";
import { INTAKE_KINDS } from "./intake-kind";

const id = z.string().trim().min(1).max(64);

export const listIntakeSchema = z.object({
  kind: z.enum(INTAKE_KINDS).nullable().optional(),
  /** Which page of `limit` items, from 1. Without a limit every pending item is listed (the agent tool reads the whole list). */
  page: z.number().int().min(1).max(100000).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  /** Open the page that holds this item, when no page is given (a link to one item). */
  focusId: id.optional(),
});

export const proposalIdSchema = z.object({ proposalId: id });

// The ids of every change the page showed, so Accept and Apply only touches what the person saw.
export const acceptAndApplySchema = z.object({ proposalId: id, fieldIds: z.array(id).min(1).max(200) });

export const decideFieldSchema = z.object({
  fieldId: id,
  decision: z.enum(["ACCEPTED", "REJECTED"]),
});

export const editFieldSchema = z.object({ fieldId: id, value: z.string().trim().max(200, "Keep it under 200 characters.") });

export const proposeForExistingSchema = z.object({ documentId: id });

export const extractDocumentSchema = z.object({
  documentId: id,
  // True when the BizFile is read for a company that does not exist yet (needs companies:create).
  newCompany: z.boolean().default(false),
  aiModel: bizfileModelChoiceSchema.default("auto"),
  additionalContext: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .nullish()
    .transform((value) => (value ? value : null)),
});
