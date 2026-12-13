import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { completionStaleCutoff } from "./completion-stale-cutoff";
import { listSignerFiles, type SignerFile } from "./list-signer-files";
import { MAX_COMPLETION_ATTEMPTS } from "./max-completion-attempts";

export type FinishPhase = "waiting" | "preparing" | "ready" | "failed" | "unavailable";

export interface SignerFinish {
  signedAt: Date;
  othersLeft: number;
  completedAt: Date | null;
  phase: FinishPhase;
  files: SignerFile[];
}

// What a signer who has signed sees after signing: when, how many others are left (a number only, never names), and the
// files once they are ready. Null when the signer may not see the finish screen: not signed, the envelope is gone or ended
// without completing, or the signer must pass the code first and has not.
export async function loadSignerFinish(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; accessVerified: boolean; now: Date },
): Promise<SignerFinish | null> {
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: input.recipientId, envelopeId: input.envelopeId },
    select: { type: true, status: true, removedAt: true, requiresAccessCode: true, signedAt: true },
  });
  if (!recipient || recipient.removedAt || recipient.status !== "SIGNED") return null;
  if (recipient.requiresAccessCode && !input.accessVerified) return null;
  const envelope = await scoped.esigningEnvelope.findFirst({
    where: { id: input.envelopeId },
    select: {
      id: true,
      status: true,
      expiresAt: true,
      completedAt: true,
      deletedAt: true,
      certificateId: true,
      currentArtifactVersion: true,
      pdfGenerationStatus: true,
      pdfGenerationAttempts: true,
      pdfGenerationClaimedAt: true,
    },
  });
  if (!envelope || envelope.deletedAt) return null;
  if (envelope.status === "VOIDED" || envelope.status === "DECLINED" || envelope.status === "EXPIRED") return null;
  const open = envelope.status === "SENT" || envelope.status === "IN_PROGRESS";
  if (open && envelope.expiresAt !== null && envelope.expiresAt.getTime() <= input.now.getTime()) return null;
  const othersLeft = await scoped.esigningEnvelopeRecipient.count({
    where: { envelopeId: input.envelopeId, type: "SIGNER", removedAt: null, status: { not: "SIGNED" } },
  });
  const completed = envelope.status === "COMPLETED";
  const pdfStatus = envelope.pdfGenerationStatus;
  const attempts = envelope.pdfGenerationAttempts;
  const claimStale = envelope.pdfGenerationClaimedAt !== null && envelope.pdfGenerationClaimedAt < completionStaleCutoff(input.now);
  const files = completed ? await listSignerFiles(ctx, envelope, { id: input.recipientId, type: recipient.type }) : [];
  let phase: FinishPhase;
  if (!completed) phase = "waiting";
  else if (pdfStatus === "COMPLETED" || pdfStatus === null) phase = files.length > 0 ? "ready" : "unavailable";
  else if (pdfStatus === "FAILED") phase = attempts < MAX_COMPLETION_ATTEMPTS ? "failed" : "unavailable";
  else phase = attempts >= MAX_COMPLETION_ATTEMPTS && claimStale ? "unavailable" : "preparing";
  return {
    signedAt: recipient.signedAt ?? envelope.completedAt ?? input.now,
    othersLeft,
    completedAt: completed ? envelope.completedAt : null,
    phase,
    files: phase === "ready" ? files : [],
  };
}
