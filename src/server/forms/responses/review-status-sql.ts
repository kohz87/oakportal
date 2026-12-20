import { Prisma } from "@/generated/prisma/client";

// The review state of a response as one SQL CASE over s."metadata" (the FormSubmission alias). It follows readReviewState exactly:
// a stored reviewed, needs_follow_up or archived word wins; else a non-empty reviewedAt string means reviewed; else new.
// Missing or non-object metadata is new.
export function reviewStatusSql(): Prisma.Sql {
  return Prisma.sql`(CASE
    WHEN jsonb_typeof(s."metadata") IS DISTINCT FROM 'object' THEN 'new'
    WHEN s."metadata"->>'responseReviewStatus' IN ('reviewed', 'needs_follow_up', 'archived') THEN s."metadata"->>'responseReviewStatus'
    WHEN jsonb_typeof(s."metadata"->'reviewedAt') = 'string' AND s."metadata"->>'reviewedAt' <> '' THEN 'reviewed'
    ELSE 'new'
  END)`;
}
