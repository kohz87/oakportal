import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { loadActiveMemberEmail } from "@/lib/workspace/load-active-member-email";
import { loadDraftAnswers } from "./load-draft-answers";
import { loadSavedSpecimen } from "./load-saved-specimen";
import { loadSigningSession } from "./load-signing-session";
import { othersFilledWords } from "./others-filled-words";
import { planAutoSign } from "./plan-auto-sign";
import { recordConsent } from "./record-consent";
import { saveDraftAnswers } from "./save-draft-answers";
import { submitSignature } from "./submit-signature";
import type { SignNowMode } from "./sign-now-mode";

// The one-press path: after the confirm screen, fills every signature and initials box of this signer with the saved pictures.
// If nothing else is required the signer is signed now (through the normal submit). Otherwise the pictures are saved as a
// draft for the signer to finish on the page. When others filled in words on the documents, nothing is done: the page shows them first. Only this recipient's rows are ever written, and only the mode "auto" is accepted.
export async function applySavedSignature(
  ctx: Ctx,
  input: {
    envelopeId: string;
    recipientId: string;
    portal: { userId: string; mode: SignNowMode };
    ip: string | null;
    userAgent: string | null;
    now: Date;
  },
): Promise<{ kind: "signed" | "fill" | "read-first" }> {
  if (input.portal.mode !== "auto") throw new ConflictError("Sign by hand instead.");
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: true, now: input.now });
  if (session.state !== "consent" && session.state !== "sign") throw new ConflictError("This document is not ready to sign.");
  const email = await loadActiveMemberEmail(ctx.workspaceId, input.portal.userId);
  const signerEmail = session.recipient.email?.trim().toLowerCase() ?? "";
  if (!email || signerEmail === "" || email.trim().toLowerCase() !== signerEmail) {
    throw new ConflictError("You cannot sign this envelope now. Refresh the page to see where it stands.");
  }
  const specimen = await loadSavedSpecimen(ctx, input.portal.userId);
  if (!specimen.signature) throw new ConflictError("Save a signature first.");
  const hasInitials = specimen.initials !== null;
  // The saved pictures alone must have something to fill before consent is recorded.
  if (planAutoSign(session.documents, hasInitials).boxCount === 0) throw new ConflictError("There are no boxes to sign.");
  // Somebody signed with words, a tick or a date after the confirm screen was opened: the page shows them first, and nothing is recorded.
  if (await othersFilledWords(ctx, { envelopeId: input.envelopeId, recipientId: input.recipientId, documentIds: session.documents.map((doc) => doc.id) })) return { kind: "read-first" };
  if (session.state === "consent") {
    await recordConsent(ctx, {
      recipientId: input.recipientId,
      envelopeId: input.envelopeId,
      sessionVersion: session.recipient.sessionVersion,
      accessVerified: true,
      ip: input.ip,
      userAgent: input.userAgent,
      now: input.now,
      portal: input.portal,
    });
  }
  const draft = await loadDraftAnswers(ctx, { recipientId: input.recipientId, accessVerified: true, now: input.now });
  // Planned again with what they have already filled, so finishing waits only for what is really left.
  const plan = planAutoSign(session.documents, hasInitials, draft);
  const applied: Record<string, string> = {};
  for (const id of [...plan.signatureIds, ...plan.initialsIds]) applied[id] = "on";
  const initialsDataUrl = plan.initialsIds.length > 0 ? (specimen.initials?.dataUrl ?? draft.initials) : null;
  if (plan.finishesNow) {
    await submitSignature(ctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      signatureDataUrl: specimen.signature.dataUrl,
      initialsDataUrl,
      inputs: { ...draft.fields, ...applied },
      accessVerified: true,
      ip: input.ip,
      userAgent: input.userAgent,
      now: input.now,
      portal: input.portal,
    });
    return { kind: "signed" };
  }
  const saved = await saveDraftAnswers(ctx, {
    envelopeId: input.envelopeId,
    recipientId: input.recipientId,
    accessVerified: true,
    revision: draft.revision + 1,
    fields: { ...draft.fields, ...applied },
    signature: specimen.signature.dataUrl,
    initials: initialsDataUrl ?? undefined,
    now: input.now,
  });
  if (saved.kind === "stale") throw new ConflictError("Your answers changed in another window. Refresh the page and try again.");
  return { kind: "fill" };
}
