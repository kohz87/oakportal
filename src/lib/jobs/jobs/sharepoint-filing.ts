import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { jobResult } from "../job-result";
import type { JobContext } from "../types";

// Files the signed copies queued by completed envelopes, and the finalised documents, into SharePoint, every two minutes. Idempotent and safe to run twice at once: a filing is
// taken with a lease (claimToken), uploaded without ever replacing a file, and recorded. One workspace failing is logged and does not stop the others.
export async function sharepointFilingJob(jobCtx: JobContext): Promise<string> {
  const workspaceIds = await listActiveWorkspaceIds();
  let filed = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const result = await runSharePointFilings(makeSystemCtx(workspaceId, "SharePoint filing", []));
      filed += result.filed;
      failed += result.failed;
    } catch (err) {
      failed++;
      jobCtx.log.warn("SharePoint filing failed for workspace", { workspaceId, error: err instanceof Error ? err.name : "error" });
    }
  }
  return jobResult("Filed " + filed + " files (signed copies and finalised documents), " + failed + " not filed, across " + workspaceIds.length + " workspaces", filed, failed);
}
