import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { formatDate } from "@/lib/time/format";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { sortSignerFields } from "@/lib/esigning-fields/sort-signer-fields";
import { runAfterResponse } from "@/lib/http/run-after-response";
import { storeFile } from "@/lib/storage/store-file";
import { decodeSignaturePng } from "./decode-signature-png";
import { discardDraftFiles } from "./discard-draft-files";
import { logger } from "@/lib/log/logger";
import { normaliseSignaturePng } from "./normalise-signature-png";
import { rejectBlankSignature } from "./reject-blank-signature";
import { FieldProblemsError } from "./field-problems-error";
import { findUnfitAnswers } from "./find-unfit-answers";
import { finishEnvelopeCompletion } from "./finish-envelope-completion";
import { loadSavedSpecimen } from "./load-saved-specimen";
import { loadSigningSession } from "./load-signing-session";
import { notifyActivatedSigners } from "./notify-activated-signers";
import { planFieldValues, type PlanField } from "./plan-field-values";
import { savedPictureFlags } from "./saved-picture-flags";
import { signEnvelope } from "./sign-envelope";
import { signerCtx } from "./signer-ctx";

export interface SubmitSignatureInput {
  envelopeId: string;
  recipientId: string;
  signatureDataUrl: string | null;
  /** The separate initials image; only read when the signer has Initials fields. */
  initialsDataUrl?: string | null;
  inputs: Record<string, string>;
  accessVerified: boolean;
  ip: string | null;
  userAgent: string | null;
  now: Date;
  /** Set when the session was opened through the staff hand-off. */
  portal?: { userId: string } | null;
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
  const needsSignature = fields.some((f) => f.type === "SIGNATURE");
  const firstInitials = session.documents.flatMap((d) => sortSignerFields(d.fields)).find((f) => f.type === "INITIALS");
  let signatureBytes: Uint8Array | null = null;
  if (needsSignature && input.signatureDataUrl) {
    signatureBytes = normaliseSignaturePng(decodeSignaturePng(input.signatureDataUrl));
    rejectBlankSignature(signatureBytes);
  }
  let initialsBytes: Uint8Array | null = null;
  if (firstInitials && input.initialsDataUrl) {
    try {
      initialsBytes = normaliseSignaturePng(decodeSignaturePng(input.initialsDataUrl));
      rejectBlankSignature(initialsBytes);
    } catch (err) {
      // Named as a problem with the initials, so the page points at that pad and not at the signature.
      if (!(err instanceof ValidationError)) throw err;
      throw new FieldProblemsError([{ fieldId: firstInitials.id, why: "initials" }], { [firstInitials.id]: ["Draw or type your initials."] });
    }
  }
  const plan = planFieldValues(fields, input.inputs, formatDate(input.now), {
    signature: signatureBytes !== null,
    initials: initialsBytes !== null,
  });
  const unfit = await findUnfitAnswers(sctx, session.documents, input.inputs, session.recipient.name);
  if (!plan.ok || unfit.length > 0) {
    // Listed in the order the signer reads the fields. Nothing is stored or recorded for a refused attempt.
    const order = session.documents.flatMap((d) => sortSignerFields(d.fields)).map((f) => f.id);
    const problems = [...(plan.ok ? [] : plan.problems), ...unfit].sort((x, y) => order.indexOf(x.fieldId) - order.indexOf(y.fieldId));
    const fieldErrors = plan.ok ? {} : { ...plan.fieldErrors };
    for (const problem of unfit) fieldErrors[problem.fieldId] = [problem.why === "print" ? "This answer has characters that can't be printed." : "This answer does not fit its box."];
    throw new FieldProblemsError(problems, fieldErrors);
  }
  // The server decides whether a saved picture was used, by comparing it with the staff signer's own.
  const eventMetadata = input.portal
    ? { access: "oakportal", portalUserId: input.portal.userId, ...savedPictureFlags(await loadSavedSpecimen(sctx, input.portal.userId), { signature: signatureBytes, initials: initialsBytes }) }
    : undefined;
  let signatureFileId: string | null = null;
  if (signatureBytes) {
    const stored = await storeFile(sctx, { name: "signature.png", mimeType: "image/png", bytes: signatureBytes });
    signatureFileId = stored.id;
  }
  let initialsFileId: string | null = null;
  if (initialsBytes) {
    const stored = await storeFile(sctx, { name: "initials.png", mimeType: "image/png", bytes: initialsBytes });
    initialsFileId = stored.id;
  }
  const outcome = await signEnvelope(sctx, {
    envelopeId: input.envelopeId,
    recipientId: input.recipientId,
    sessionVersion: session.recipient.sessionVersion,
    writes: plan.writes,
    signatureFileId,
    initialsFileId,
    now: input.now,
    ip: input.ip,
    userAgent: input.userAgent,
    todayValue: formatDate(input.now),
    eventMetadata,
  });
  await discardDraftFiles(sctx, outcome.draftFileIds);
  if (outcome.completed) {
    // The completion mails carry large files, so they go after the response: the last signer does not wait for them.
    await finishEnvelopeCompletion(makeSystemCtx(sctx.workspaceId, "E-signing", []), input.envelopeId, { defer: runAfterResponse });
  }
  // The signature is already recorded: a mail failure must not fail this signer or hold back the next one.
  try {
    await notifyActivatedSigners(sctx.workspaceId, input.envelopeId, outcome.activatedRecipientIds);
  } catch (err) {
    logger.error("could not mail the next signers", { envelopeId: input.envelopeId, error: err instanceof Error ? err.message : "unknown" });
  }
  return { completed: outcome.completed };
}
