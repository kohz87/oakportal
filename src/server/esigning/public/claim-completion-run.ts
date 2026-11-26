import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { randomUUID } from "node:crypto";
import { getScopedDb } from "@/lib/db/scoped";

// Only one worker stamps and files a completed envelope: the claim moves PENDING to PROCESSING in one conditional update.
export async function claimCompletionRun(workspaceId: string, envelopeId: string): Promise<string | null> {
  const db = getScopedDb(makeSystemCtx(workspaceId, "E-signing", []));
  const claimId = randomUUID();
  const claimed = await db.esigningEnvelope.updateMany({
    where: { id: envelopeId, workspaceId, status: "COMPLETED", pdfGenerationStatus: { in: ["PENDING", "FAILED"] } },
    data: {
      pdfGenerationStatus: "PROCESSING",
      pdfGenerationClaimId: claimId,
      pdfGenerationClaimedAt: new Date(),
      pdfGenerationAttempts: { increment: 1 },
    },
  });
  return claimed.count === 1 ? claimId : null;
}
