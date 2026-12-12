import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { runAfterResponse } from "@/lib/http/run-after-response";
import { completionFailureReason } from "./completion-failure-reason";
import { completionState } from "./completion-state";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { finishEnvelopeCompletion } from "./public/finish-envelope-completion";
import { envelopeOnlySchema } from "./schemas";

export type RetryCompletionOutcome = { outcome: "done" } | { outcome: "failed"; reason: string };

// A person makes the signed files again once the automatic tries are used up (or at any failed try). It goes through the
// same claim as the automatic run, so two runs cannot overlap. Every attempt is audited before it starts, so one that is
// cut off still says who asked, and again with its outcome. Staff with edit rights only.
export async function retryEnvelopeCompletion(ctx: Ctx, input: unknown): Promise<RetryCompletionOutcome> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "make signed files");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  if (completionState({ ...envelope, artifacts: [] }, new Date())?.kind !== "failed") {
    throw new ConflictError("There is nothing to try again for this envelope.");
  }
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ESIGNING_COMPLETION_RETRY_STARTED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Started to make the signed files of " + envelope.title + " again",
    });
  });
  // The completion mails carry large files, so they go after the response here too.
  const outcome = await finishEnvelopeCompletion(makeSystemCtx(ctx.workspaceId, "E-signing", []), envelope.id, { defer: runAfterResponse });
  const tail = outcome === "done" ? ": made" : outcome === "failed" ? ": failed again" : ": already being made";
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ESIGNING_COMPLETION_RETRIED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Tried again to make the signed files of " + envelope.title + tail,
    });
  });
  if (outcome === "skipped") throw new ConflictError("The files are already being made.");
  if (outcome === "failed") {
    const fresh = await loadEnvelope(ctx, envelope.id);
    return { outcome: "failed", reason: completionFailureReason(fresh.pdfGenerationError) };
  }
  return { outcome: "done" };
}
