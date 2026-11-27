import type { PrismaClient } from "@/generated/prisma/client";
import { readPurgeReportFiles } from "./purge-read-report-files";

export interface PurgeImportMarker {
  source: "import record" | "import report file";
  // The workspace where the person who ran the import was signed in, when known. The audit entry goes there.
  startedInWorkspaceId: string | null;
}

// Proof that the workspace came from an Oakcloud import: a finished, non-dry-run import record that lists it (the page
// in Setup), or a real import report file from the command-line import (scripts/migration/reports/). Null when neither names it.
export async function findPurgeImportMarker(db: PrismaClient, workspaceId: string, reportsDir: string): Promise<PurgeImportMarker | null> {
  const rows = await db.$queryRaw<{ started: string | null }[]>`
    SELECT "startedInWorkspaceId" AS started FROM "OakcloudImport"
    WHERE "finalReport" IS NOT NULL AND COALESCE("finalReport"->>'dryRun', 'false') <> 'true'
      AND EXISTS (
        SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof("finalReport"->'workspaces') = 'array' THEN "finalReport"->'workspaces' ELSE '[]'::jsonb END) w
        WHERE w->>'id' = ${workspaceId} OR w->>'workspaceId' = ${workspaceId})
    ORDER BY "createdAt" DESC LIMIT 1`;
  if (rows.length > 0) return { source: "import record", startedInWorkspaceId: rows[0].started };
  if ((await readPurgeReportFiles(reportsDir)).has(workspaceId)) return { source: "import report file", startedInWorkspaceId: null };
  return null;
}
