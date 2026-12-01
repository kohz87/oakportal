import { Prisma } from "@/generated/prisma/client";

// The FROM and WHERE of the responses still waiting for a person, as one SQL piece shared by the count behind the Forms tab badge and the
// per-form counts on the Forms list, so the two always agree: a live response of a live form in this workspace, not marked reviewed (metadata.reviewedAt
// empty), and either flagged or not sent to intake. This is the same rule as the New and Flagged status words on a response.
export function newResponsesFrom(workspaceId: string): Prisma.Sql {
  return Prisma.sql`
    FROM "FormSubmission" s
    JOIN "Form" f ON f."id" = s."formId" AND f."workspaceId" = s."workspaceId"
    WHERE s."workspaceId" = ${workspaceId}
      AND s."deletedAt" IS NULL
      AND f."deletedAt" IS NULL
      AND COALESCE(s."metadata"->>'reviewedAt', '') = ''
      AND (
        s."hasUnresolvedAiWarning"
        OR NOT EXISTS (
          SELECT 1 FROM "Proposal" p
          WHERE p."workspaceId" = s."workspaceId" AND p."sourceKind" = 'FORM' AND p."sourceRef" = s."id"
        )
      )`;
}
