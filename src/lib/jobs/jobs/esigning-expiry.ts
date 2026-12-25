import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { completionStaleCutoff } from "@/server/esigning/public/completion-stale-cutoff";
import { discardDraftFiles } from "@/server/esigning/public/discard-draft-files";
import { finishEnvelopeCompletion } from "@/server/esigning/public/finish-envelope-completion";
import { MAX_COMPLETION_ATTEMPTS } from "@/server/esigning/public/max-completion-attempts";
import { sweepDraftFiles } from "@/server/esigning/public/sweep-draft-files";
import { takeDrafts } from "@/server/esigning/public/take-drafts";
import { writeSigningEvent } from "@/server/esigning/public/write-signing-event";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";

// Expires open envelopes past their expiry, and retries completion runs that failed, never started (PENDING) or hung
// (PROCESSING for over 15 minutes), up to five attempts. One workspace failing is logged and does not stop the others.
// Idempotent: expiry only moves open envelopes; a retry is a conditional claim. Registered every 30 minutes in register-core-jobs.ts.
export async function esigningExpiryJob(jobCtx: JobContext): Promise<string> {
  const now = new Date();
  const workspaceIds = await listActiveWorkspaceIds();
  let expired = 0;
  let retried = 0;
  let failedWorkspaces = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const ctx = makeSystemCtx(workspaceId, "E-signing expiry", []);
      const scoped = getScopedDb(ctx);
      const due = await scoped.esigningEnvelope.findMany({
        where: { status: { in: ["SENT", "IN_PROGRESS"] }, expiresAt: { lte: now } },
        select: { id: true },
      });
      for (const envelope of due) {
        const moved = await scoped.$transaction(async (tx) => {
          const result = await tx.esigningEnvelope.updateMany({
            // Still past due when it is written: staff may have moved the date since the list above was read.
            where: { id: envelope.id, workspaceId, status: { in: ["SENT", "IN_PROGRESS"] }, expiresAt: { lte: now } },
            data: { status: "EXPIRED" },
          });
          if (result.count !== 1) return null;
          await writeSigningEvent(tx, ctx, { envelopeId: envelope.id, recipientId: null, action: "EXPIRED", ip: null, userAgent: null });
          // An expired envelope cannot be signed, so its saved progress goes.
          return takeDrafts(tx, { envelopeId: envelope.id });
        });
        if (moved === null) continue;
        expired++;
        await discardDraftFiles(ctx, moved);
      }
      const failed = await scoped.esigningEnvelope.findMany({
        where: {
          status: "COMPLETED",
          pdfGenerationAttempts: { lt: MAX_COMPLETION_ATTEMPTS },
          OR: [
            { pdfGenerationStatus: { in: ["PENDING", "FAILED"] } },
            { pdfGenerationStatus: "PROCESSING", pdfGenerationClaimedAt: { lt: completionStaleCutoff(now) } },
          ],
        },
        select: { id: true },
      });
      for (const envelope of failed) {
        try {
          if ((await finishEnvelopeCompletion(ctx, envelope.id)) === "done") retried++;
        } catch (err) {
          jobCtx.log.warn("e-signing completion retry failed", { workspaceId, envelopeId: envelope.id, error: err instanceof Error ? err.message : String(err) });
        }
      }
      // Housekeeping goes last and on its own: a failure here must not stop any expiry or completion above.
      try {
        await sweepDraftFiles(ctx, now);
      } catch (err) {
        jobCtx.log.warn("e-signing draft file sweep failed", { workspaceId, error: err instanceof Error ? err.message : String(err) });
      }
    } catch (err) {
      failedWorkspaces++;
      jobCtx.log.warn("e-signing expiry failed for workspace", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return workspaceJobResult("Expired " + expired + " envelopes, completed " + retried + " retried completions across " + workspaceIds.length + " workspaces", workspaceIds.length - failedWorkspaces, failedWorkspaces);
}
