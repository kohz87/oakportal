import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";
import { holdRun, type HeldRun } from "./hold-run";

// Ends a run, with why it stopped early if it did, and frees its company or contact for the next one. A search that was sent but has no saved result counts as one credit and has no result: it may have been paid.
export async function finishRun(ctx: Ctx, run: HeldRun, errorCode: SentrowebErrorCode | null): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await holdRun(tx, run);
    const { count: unsaved } = await tx.screeningCheck.updateMany({ where: { runId: run.id, status: "NOT_RUN", submittedAt: { not: null } }, data: { status: "ERROR", errorCode: errorCode ?? "UNEXPECTED_ERROR", checkedAt: new Date() } });
    const { companyId, creditsUsed } = await tx.screeningRun.update({
      where: { id: run.id },
      data: { status: errorCode ? "FAILED" : "COMPLETED", errorCode, activeKey: null, claimToken: null, finishedAt: new Date(), creditsUsed: { increment: unsaved } },
      select: { companyId: true, creditsUsed: true },
    });
    const checks = await tx.screeningCheck.findMany({ where: { runId: run.id }, select: { contactId: true, status: true } });
    const withResult = checks.filter(({ status }) => status === "CLEAR" || status === "POSSIBLE_MATCH").length;
    await writeAudit(tx, ctx, {
      action: errorCode ? "SCREENING_RUN_FAILED" : "SCREENING_RUN_FINISHED",
      resource: companyId ? "companies" : "contacts",
      resourceId: companyId ?? checks[0]?.contactId ?? undefined,
      summary: "Sentroweb check " + (errorCode ? "stopped early" : "done") + ": " + withResult + " of " + checks.length + " names have a result",
      after: { runId: run.id, creditsUsed, errorCode },
    });
  });
}
