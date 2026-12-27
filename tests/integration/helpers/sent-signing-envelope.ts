import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { askForCode } from "./ask-for-code";
import { makePdfBytes } from "./make-pdf-bytes";
import { makeVaultUser } from "./make-vault-user";
import { SIGNING_GRANTS } from "./signing-constants";
import { tokenFromLink } from "./token-from-link";

// A sent envelope with one made-up signer (Mei Ling Tan). requiresAccessCode decides whether the signer must enter a
// one-time code first; secondSigner adds Wei Ming Lim, signing in parallel, whose link comes back as otherToken.
export async function sentSigningEnvelope(label: string, options: { requiresAccessCode: boolean; secondSigner?: boolean }) {
  const staff = await makeVaultUser(label, SIGNING_GRANTS);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
    visibility: "EVERYONE",
  });
  const { recipients } = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: options.secondSigner ? "PARALLEL" : "SEQUENTIAL",
    recipients: [
      {
        name: "Mei Ling Tan",
        email: "mei.ling@kopi.example",
        type: "SIGNER",
        documentIds: [added.envelopeDocumentId],
      },
      ...(options.secondSigner
        ? [{ name: "Wei Ming Lim", email: "wei.ming@kopi.example", type: "SIGNER" as const, documentIds: [added.envelopeDocumentId] }]
        : []),
    ],
  });
  await autoPlaceSignatureFields(staff.ctx, { envelopeId });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  });
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  if (options.requiresAccessCode) await askForCode(recipients[0]!.id);
  return {
    staff,
    envelopeId,
    recipientId: recipients[0]!.id,
    documentId: added.envelopeDocumentId,
    token: tokenFromLink(sent.links.find((link) => link.recipientId === recipients[0]!.id)!.url),
    otherToken: options.secondSigner ? tokenFromLink(sent.links.find((link) => link.recipientId === recipients[1]!.id)!.url) : null,
  };
}
