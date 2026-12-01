import { z } from "zod";
import { deadlineSortSchema } from "./deadline-sort-keys";

export const DEADLINE_STATUSES = ["OPEN", "COMPLETED", "WAIVED", "CANCELLED"] as const;
export const FILING_RESPONSIBILITIES = ["OAKCLOUD", "CLIENT", "EXTERNAL_PROVIDER", "UNCONFIRMED"] as const;

export const idInput = z.string().min(1).max(64);
// A calendar day from the client, stored as UTC midnight of that day (the @db.Date convention).
export const dayInput = z.iso.date().transform((day) => new Date(day + "T00:00:00.000Z"));

const filterFields = {
  status: z.array(z.enum(DEADLINE_STATUSES)).optional(),
  from: dayInput.optional(),
  to: dayInput.optional(),
  companyId: idInput.optional(),
  ownerId: idInput.optional(),
  serviceId: idInput.optional(),
  // Open deadlines due before today (the Overdue tile). Wins over a status filter.
  overdue: z.boolean().optional(),
  // Open deadlines whose filing status is still to be confirmed (the To be confirmed tile).
  unconfirmed: z.boolean().optional(),
  // Open deadlines not yet late whose date is settled (the Pending filing tile).
  pending: z.boolean().optional(),
  // Open deadlines whose date needs checking, late or not (the Date to check filter).
  needsCheck: z.boolean().optional(),
  // Only these filing types, by rule code (the ECI, Form C, AGM and AR chips).
  ruleCodes: z.array(z.string().min(1).max(100)).max(20).optional(),
};

export const listDeadlinesSchema = z
  .object({
    ...filterFields,
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(200).default(50),
    // A column order for the table. Without it the list is earliest due first.
    sort: deadlineSortSchema.optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, { message: "From must be on or before to", path: ["to"] });

// Views (matrix, calendar, workload) need a bounded range.
export const deadlineRangeSchema = z
  .object({
    ...filterFields,
    from: dayInput,
    to: dayInput,
  })
  .refine((v) => v.from <= v.to, { message: "From must be on or before to", path: ["to"] })
  .refine((v) => v.to.getTime() - v.from.getTime() <= 400 * 86_400_000, {
    message: "A view covers at most 400 days",
    path: ["to"],
  });

// The matrix and the workload view cover every open deadline, so they take filters but no date range. The stat tiles narrow
// them in place: overdue, unconfirmed (both open only) or one status (the matrix then leaves out the other side).
export const deadlineMatrixSchema = z.object({
  companyId: idInput.optional(),
  ownerId: idInput.optional(),
  serviceId: idInput.optional(),
  ruleCodes: z.array(z.string().min(1).max(100)).max(20).optional(),
  overdue: z.boolean().optional(),
  unconfirmed: z.boolean().optional(),
  pending: z.boolean().optional(),
  needsCheck: z.boolean().optional(),
  status: z.array(z.enum(DEADLINE_STATUSES)).max(4).optional(),
});
export const deadlineWorkloadSchema = deadlineMatrixSchema;

export const deadlineIdSchema = z.object({ deadlineId: idInput });
export const emptyInputSchema = z.object({});

export const assignOwnerSchema = z.object({
  deadlineId: idInput,
  ownerUserId: idInput.nullable(),
});

export const setResponsibilitySchema = z.object({
  deadlineId: idInput,
  filingResponsibility: z.enum(FILING_RESPONSIBILITIES),
  filingProviderName: z.string().trim().min(1).max(200).nullable().optional(),
  deliveryClientServiceId: idInput.nullable().optional(),
});

export const PROOF_NOTE_MAX = 2000;

// A proof file arriving with the close request: the bytes are stored only after the checks pass.
export const proofFileInputSchema = z.object({
  name: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(255),
  bytes: z.instanceof(Uint8Array),
});

export const closeDeadlineWithProofSchema = z
  .object({
    deadlineId: idInput,
    proofNote: z.string().trim().min(1).max(PROOF_NOTE_MAX).optional(),
    proofFile: proofFileInputSchema.optional(),
  })
  .refine((v) => Boolean(v.proofNote) || Boolean(v.proofFile), {
    message: "Marking as filed needs proof: a note or a file.",
    path: ["proofNote"],
  });

export const closeDeadlineSchema = z
  .object({
    deadlineId: idInput,
    proofNote: z.string().trim().min(1).max(2000).optional(),
    proofFileId: idInput.optional(),
  })
  .refine((v) => Boolean(v.proofNote) || Boolean(v.proofFileId), {
    message: "Marking as filed needs proof: a note or a file.",
    path: ["proofNote"],
  });

export const waiveDeadlineSchema = z.object({
  deadlineId: idInput,
  reason: z.string().trim().min(3).max(500),
});
