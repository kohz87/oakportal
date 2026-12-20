import { Prisma } from "@/generated/prisma/client";
import type { ResponseStatusFilter } from "./response-filter";
import { reviewStatusSql } from "./review-status-sql";

// The status chip as SQL (null for All). New and Intake are the same review state, split by whether a proposal exists. Flagged is the
// unresolved AI warning in any review state.
export function statusFilterSql(status: ResponseStatusFilter): Prisma.Sql | null {
  const review = reviewStatusSql();
  const hasProposal = Prisma.sql`EXISTS (SELECT 1 FROM "Proposal" p WHERE p."workspaceId" = s."workspaceId" AND p."sourceKind" = 'FORM' AND p."sourceRef" = s."id")`;
  switch (status) {
    case "all":
      return null;
    case "new":
      return Prisma.sql`(${review} = 'new' AND NOT s."hasUnresolvedAiWarning" AND NOT ${hasProposal})`;
    case "intake":
      return Prisma.sql`(${review} = 'new' AND NOT s."hasUnresolvedAiWarning" AND ${hasProposal})`;
    case "flagged":
      return Prisma.sql`s."hasUnresolvedAiWarning"`;
    case "needs_follow_up":
      return Prisma.sql`${review} = 'needs_follow_up'`;
    case "reviewed":
      return Prisma.sql`${review} = 'reviewed'`;
    case "archived":
      return Prisma.sql`${review} = 'archived'`;
  }
}
