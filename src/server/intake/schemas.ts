import { z } from "zod";
import { INTAKE_KINDS } from "./intake-kind";

const id = z.string().trim().min(1).max(64);

export const listIntakeSchema = z.object({ kind: z.enum(INTAKE_KINDS).nullable().optional() });

export const proposalIdSchema = z.object({ proposalId: id });

export const decideFieldSchema = z.object({
  fieldId: id,
  decision: z.enum(["ACCEPTED", "REJECTED"]),
});

export const extractDocumentSchema = z.object({
  documentId: id,
  additionalContext: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .nullish()
    .transform((value) => (value ? value : null)),
});
