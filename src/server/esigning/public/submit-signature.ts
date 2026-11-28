import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { formatDate } from "@/lib/time/format";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { decodeSignaturePng } from "./decode-signature-png";
import { logger } from "@/lib/log/logger";
import { normaliseSignaturePng } from "./normalise-signature-png";
import { rejectBlankSignature } from "./reject-blank-signature";
import { finishEnvelopeCompletion } from "./finish-envelope-completion";
import { loadSigningSession } from "./load-signing-session";
import { notifyActivatedSigners } from "./notify-activated-signers";
import { planFieldValues, type PlanField } from "./plan-field-values";
import { signUnderLock } from "./sign-under-lock";
import { signerCtx } from "./signer-ctx";

export interface SubmitSignatureInput {
  envelopeId: string;
  recipientId: string;
  signatureDataUrl: string | null;
  inputs: Record<string, string>;
  accessVerified: boolean;
  ip: string | null;
  userAgent: string | null;
  now: Date;
}

const NOT_READY: Record<string, string> = {
  consent: "Agree to the consent first.",
  code: "Enter the code we sent you first.",
  waiting: "It is not your turn to sign yet.",
  signed: "You have already signed this document.",
  "declined-by-you": "You declined this document.",
  completed: "This document is already complete.",
  voided: "This document was voided.",
  declined: "This document was declined.",
  expired: "This signing link has expired.",
};

// Signs every field that belongs to the signer, then completes the envelope if this was the last signature.
// The PDF work runs after the signing transaction, so a failure there never undoes a signature.
export async function submitSignature(ctx: Ctx, input: SubmitSignatureInput): Promise<{ completed: boolean }> {
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: input.accessVerified, now: input.now });
  const sctx = signerCtx(ctx, session.recipient.name);
  if (session.state !== "sign") throw new ConflictError(NOT_READY[session.state] ?? "This document is not ready to sign.");
  const fields: PlanField[] = session.documents.flatMap((d) =>
    d.fields.map((f) => ({ id: f.id, type: f.type, required: f.required, label: f.label })),
  );
  const needsSignature = fields.some((f) => f.type === "SIGNATURE" || f.type === "INITIALS");
  let signatureFileId: string | null = null;
  if (needsSignature && input.signatureDataUrl) {
    const bytes = normaliseSignaturePng(decodeSignaturePng(input.signatureDataUrl));
    rejectBlankSignature(bytes);
    const stored = await storeFile(sctx, { name: "signature.png", mimeType: "image/png", bytes });
    signatureFileId = stored.id;
  }
  const plan = planFieldValues(fields, input.inputs, formatDate(input.now), signatureFileId !== null);
  if (!plan.ok) throw new ValidationError("Some fields need attention.", plan.fieldErrors);
  const outcome = await signUnderLock(sctx, {
    envelopeId: input.envelopeId,
    recipientId: input.recipientId,
    writes: plan.writes,
    signatureFileId,
    now: input.now,
    ip: input.ip,
    userAgent: input.userAgent,
    todayValue: formatDate(input.now),
  });
  if (outcome.completed) {
    await finishEnvelopeCompletion(makeSystemCtx(sctx.workspaceId, "E-signing", []), input.envelopeId);
  }
  // The signature is already recorded: a mail failure must not fail this signer or hold back the next one.
  try {
    await notifyActivatedSigners(sctx.workspaceId, input.envelopeId, outcome.activatedRecipientIds);
  } catch (err) {
    logger.error("could not mail the next signers", { envelopeId: input.envelopeId, error: err instanceof Error ? err.message : "unknown" });
  }
  return { completed: outcome.completed };
}
