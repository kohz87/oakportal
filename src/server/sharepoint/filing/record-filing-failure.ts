import { writeAudit } from "@/lib/audit/write-audit";
import type { EsigningSharePointFiling } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { GraphError } from "@/lib/graph/graph-error";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { FILING_MAX_ATTEMPTS } from "@/lib/sharepoint/sharepoint-constants";
import { SharePointNeedsPerson } from "@/lib/sharepoint/sharepoint-needs-person";
import { graphFailureText } from "../graph-failure-text";
import { filingBackoffMs } from "./filing-backoff";
import { FilingNeedsReview } from "./filing-needs-review";
import { isNetworkFailure } from "./is-network-failure";
import { isPersonMatter } from "./is-person-matter";
import { filingAuditTarget } from "./filing-audit-target";

// Records why a try failed. A filing that needs a person (FilingNeedsReview, or a name problem that waiting never fixes) goes to REVIEW_REQUIRED at once. Any other failure is tried again later (FAILED_RETRYABLE,
// the wait doubling each time); after FILING_MAX_ATTEMPTS tries it goes to REVIEW_REQUIRED when Microsoft refused it in a way a person must fix
// (access, not found), else FAILED_PERMANENT. Only the worker that holds the claimToken writes. The text kept is plain words: no token, no answer body.
export async function recordFilingFailure(ctx: Ctx, row: EsigningSharePointFiling, err: unknown, now: Date = new Date()): Promise<void> {
  const reviewNow = err instanceof FilingNeedsReview || err instanceof SharePointNeedsPerson;
  const network = isNetworkFailure(err);
  const text = reviewNow ? (err as Error).message : err instanceof GraphError ? graphFailureText(err) : network ? "SharePoint did not answer in time, or could not be reached." : "The filing failed unexpectedly. See the server log.";
  if (!reviewNow && !network && !(err instanceof GraphError)) logUnexpectedError("SharePoint filing failed", err);
  const exhausted = row.attempts >= FILING_MAX_ATTEMPTS;
  const status = reviewNow ? "REVIEW_REQUIRED" : !exhausted ? "FAILED_RETRYABLE" : isPersonMatter(err) ? "REVIEW_REQUIRED" : "FAILED_PERMANENT";
  await getScopedDb(ctx).$transaction(async (tx) => {
    const moved = await tx.esigningSharePointFiling.updateMany({
      where: { id: row.id, claimToken: row.claimToken },
      data: {
        status,
        claimToken: null,
        leaseExpiresAt: null,
        availableAt: status === "FAILED_RETRYABLE" ? new Date(now.getTime() + filingBackoffMs(row.attempts)) : undefined,
        lastError: text.slice(0, 2000),
        lastErrorCode: err instanceof GraphError ? "graph_" + err.status : reviewNow ? "needs_review" : network ? "network" : "unexpected",
      },
    });
    if (moved.count !== 1 || status === "FAILED_RETRYABLE") return;
    await writeAudit(tx, ctx, {
      action: status === "REVIEW_REQUIRED" ? "ESIGNING_SHAREPOINT_FILING_REVIEW" : "ESIGNING_SHAREPOINT_FILING_FAILED",
      ...filingAuditTarget(row),
      summary: (status === "REVIEW_REQUIRED" ? "SharePoint filing needs a person: " : "SharePoint filing gave up: ") + row.documentTitleSnapshot + ". " + text,
    });
  });
}
