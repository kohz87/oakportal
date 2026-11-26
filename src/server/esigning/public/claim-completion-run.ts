import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { randomUUID } from "node:crypto";
import { getScopedDb } from "@/lib/db/scoped";
import { completionStaleCutoff } from "./completion-stale-cutoff";

// Only one worker stamps and files a completed envelope: the claim moves PENDING or FAILED to PROCESSING in one
// conditional update. A PROCESSING run whose claim is older than 15 minutes is taken over (its worker died).
export async function claimCompletionRun(workspaceId: string, envelopeId: string): Promise<string | null> {
  const db = getScopedDb(makeSystemCtx(workspaceId, "E-signing", []));
  const claimId = randomUUID();
  const now = new Date();
  const claimed = await db.esigningEnvelope.updateMany({
    where: { id: envelopeId, workspaceId, status: "COMPLETED", OR: [
        { pdfGenerationStatus: { in: ["PENDING", "FAILED"] } },
        { pdfGenerationStatus: "PROCESSING", pdfGenerationClaimedAt: { lt: completionStaleCutoff(now) } },
      ],
    },
    data: {
      pdfGenerationStatus: "PROCESSING",
      pdfGenerationClaimId: claimId,
      pdfGenerationClaimedAt: now,
      pdfGenerationAttempts: { increment: 1 },
    },
  });
  return claimed.count === 1 ? claimId : null;
}
