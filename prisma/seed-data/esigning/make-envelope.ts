import type { Ctx } from "../../../src/lib/ctx/types";
import { addEnvelopeDocument } from "../../../src/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "../../../src/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "../../../src/server/esigning/create-envelope-draft";
import { sendEnvelope } from "../../../src/server/esigning/send-envelope";
import { setEnvelopeRecipients } from "../../../src/server/esigning/set-envelope-recipients";

export interface SeedSigner {
  name: string;
  email: string;
  role: string;
  /** The officer and contact records of the signer: signature blocks find their signer by these. */
  officerId: string;
  contactId: string | null;
}

export interface MakeEnvelopeInput {
  title: string;
  message: string;
  companyId: string;
  generatedDocumentId: string;
  signers: readonly SeedSigner[];
  send: boolean;
}

// Builds an envelope through the real services: draft, one generated document, sequential signers, and optionally sends it. Returns the signing links (in signer order) when sent.
export async function makeEnvelope(ctx: Ctx, input: MakeEnvelopeInput): Promise<{ envelopeId: string; signerIds: string[]; links: string[] }> {
  const { envelopeId } = await createEnvelopeDraft(ctx, { title: input.title, companyId: input.companyId, message: input.message });
  const doc = await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: input.generatedDocumentId } });
  const saved = await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: input.signers.map((s, i) => ({
      name: s.name,
      email: s.email,
      role: s.role,
      officerId: s.officerId,
      contactId: s.contactId,
      type: "SIGNER",
      order: i + 1,
      documentIds: [doc.envelopeDocumentId],
    })),
  });
  // Saving the signers has put a box on each signature block of theirs, as in the app. A document without blocks gets its boxes on the last page.
  await autoPlaceSignatureFields(ctx, { envelopeId });
  const links = input.send ? (await sendEnvelope(ctx, { envelopeId })).links.map((l) => l.url) : [];
  return { envelopeId, signerIds: saved.recipients.map((r) => r.id), links };
}
