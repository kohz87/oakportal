import { Prisma } from "@/generated/prisma/client";
import { reviewStatusSql } from "./responses/review-status-sql";

// The FROM and WHERE of the responses still waiting for a person, as one SQL piece shared by the count behind the Forms tab badge and the
// per-form counts on the Forms list, so the two always agree: a live response of a live form in this workspace that is New or Needs follow-up
// (read the same way as readReviewState, so an imported Oakcloud state counts too), and either flagged or not sent to intake. A response that
// is Reviewed or Archived is never waiting. Flagged responses wait unless a person has settled them.
export function newResponsesFrom(workspaceId: string): Prisma.Sql {
  return Prisma.sql`
    FROM "FormSubmission" s
    JOIN "Form" f ON f."id" = s."formId" AND f."workspaceId" = s."workspaceId"
    WHERE s."workspaceId" = ${workspaceId}
      AND s."deletedAt" IS NULL
      AND f."deletedAt" IS NULL
      AND ${reviewStatusSql()} IN ('new', 'needs_follow_up')
      AND (
        s."hasUnresolvedAiWarning"
        OR ${reviewStatusSql()} = 'needs_follow_up'
        OR NOT EXISTS (
          SELECT 1 FROM "Proposal" p
          WHERE p."workspaceId" = s."workspaceId" AND p."sourceKind" = 'FORM' AND p."sourceRef" = s."id"
        )
      )`;
}
