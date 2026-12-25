import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { makePdfBytes } from "./make-pdf-bytes";
import { tokenFromLink } from "./token-from-link";
import type { makeVaultUser } from "./make-vault-user";
import { appliedBoxes } from "./applied-boxes";
import { sessionVersionOf } from "./session-version-of";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";

// An envelope with one made-up document and one signer, sent and signed, so it completes (signed copies, certificate, vault copies).
export async function completeEnvelope(staff: Awaited<ReturnType<typeof makeVaultUser>>, options: { withCompany: boolean; fileName?: string }) {
  const { ctx } = staff;
  const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Share transfer", companyId: options.withCompany ? staff.company.id : null });
  const added = await addEnvelopeDocument(ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: options.fileName ?? "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
    visibility: "EVERYONE",
  });
  await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [added.envelopeDocumentId] }],
  });
  await autoPlaceSignatureFields(ctx, { envelopeId });
  await setEnvelopeDelivery(ctx, {
    envelopeId,
    deliveryMethod: "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: false,
    copyCcOnCompletion: false,
    attachCertificate: true,
    saveToSharePoint: false,
  });
  const sent = await sendEnvelope(ctx, { envelopeId });
  const link = await resolveSigningToken(tokenFromLink(sent.links[0]!.url));
  if (!link) throw new Error("The signing link did not resolve");
  const signer = publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId);
  const now = new Date();
  await recordConsent(signer, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId, ip: "203.0.113.7", userAgent: "vitest", now });
  const done = await submitSignature(signer, {
    envelopeId,
    recipientId: link.recipientId,
    signatureDataUrl: PNG_DATA_URL,
    inputs: await appliedBoxes(link.recipientId),
    accessVerified: false,
    ip: "203.0.113.7",
    userAgent: "vitest",
    now,
  });
  if (!done.completed) throw new Error("The envelope did not complete");
  return { envelopeId, documentId: added.envelopeDocumentId };
}
