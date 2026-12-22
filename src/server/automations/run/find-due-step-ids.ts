import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";

export interface DueStep {
  id: string;
  status: string;
  availableAt: Date;
  leaseExpiresAt: Date | null;
  attempts: number;
}

// The oldest step runs that can really run now: takeable (as takeableStepWhere says), every earlier step of the run succeeded, and the
// run not dismissed (DECISIONS 18), and the automation not paused. These must be part of the query: rows filtered out afterwards would fill the batch and stop every later step.
// A deleted or archived automation's steps are kept in, so they reach Needs attention. Raw SQL skips the workspace scope, so it is named here.
export async function findDueStepIds(ctx: Ctx, now: Date, limit: number): Promise<DueStep[]> {
  return getScopedDb(ctx).$queryRaw<DueStep[]>`
    SELECT s."id", s."status"::text AS "status", s."availableAt", s."leaseExpiresAt", s."attempts"
    FROM "AutomationStepRun" s
    JOIN "AutomationRun" r ON r."id" = s."runId" AND r."workspaceId" = s."workspaceId"
    JOIN "Automation" a ON a."id" = r."automationId" AND a."workspaceId" = r."workspaceId"
    WHERE s."workspaceId" = ${ctx.workspaceId}
      AND r."status"::text <> 'DISMISSED'
      AND (a."deletedAt" IS NOT NULL OR a."status"::text NOT IN ('DRAFT', 'PAUSED'))
      AND (
        (s."status"::text IN ('PENDING', 'FAILED_RETRYABLE') AND s."availableAt" <= ${now})
        OR (s."status"::text = 'PROCESSING' AND s."leaseExpiresAt" < ${now} AND s."attempts" < ${STEP_MAX_ATTEMPTS})
      )
      AND NOT EXISTS (
        SELECT 1 FROM "AutomationStepRun" e
        WHERE e."runId" = s."runId" AND e."position" < s."position" AND e."status"::text <> 'SUCCEEDED'
      )
    ORDER BY s."availableAt", s."position"
    LIMIT ${limit}`;
}
