import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { listAllWorkspaceIds } from "@/lib/workspace/list-all-workspace-ids";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";
import { cleanFormsInWorkspace } from "./forms-cleanup-workspace";

// Purges form drafts past their expiry, and form uploads that belong to neither a draft nor a submission and are over
// 24 hours old, one workspace at a time (every workspace, suspended ones too) through the scoped client. Each row's stored bytes are removed first; a file whose
// bytes cannot be removed keeps its rows for the next run. One workspace failing does not stop the rest.
// Idempotent: rows and bytes already gone are skipped.
export async function formsCleanupJob(jobCtx?: JobContext): Promise<string> {
  const now = new Date();
  const provider = getStorageProvider();
  const workspaceIds = await listAllWorkspaceIds();
  const sum = { drafts: 0, uploads: 0, files: 0, kept: 0 };
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const counts = await cleanFormsInWorkspace(makeSystemCtx(workspaceId, "Forms cleanup", []), provider, now, jobCtx);
      sum.drafts += counts.drafts;
      sum.uploads += counts.uploads;
      sum.files += counts.files;
      sum.kept += counts.kept;
    } catch (err) {
      failed++;
      jobCtx?.log.warn("forms cleanup failed for workspace", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  jobCtx?.log.info("forms cleanup done", { drafts: sum.drafts, orphanUploads: sum.uploads, files: sum.files, kept: sum.kept });
  return workspaceJobResult("Removed " + sum.drafts + " expired drafts and " + sum.uploads + " orphan uploads (" + sum.files + " files)", workspaceIds.length - failed, failed);
}
