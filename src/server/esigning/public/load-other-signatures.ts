import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { loadSigningSession } from "./load-signing-session";

// One signature or initials box another signer has already filled, as the page for this signer may show it.
export interface OtherSignatureRow {
  fieldId: string;
  documentId: string;
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  kind: "signature" | "initials";
  signerName: string;
  imageFileId: string; // server only: never pass to a client component
}

// Other signers' signatures and initials on the documents this signer may see. Nothing is given before the access code is passed,
// and nothing unless the page is in the sign state. Only signed values of other people who are still on the envelope are listed.
export async function loadOtherSignatures(
  ctx: Ctx,
  input: { recipientId: string; accessVerified: boolean; now: Date },
): Promise<OtherSignatureRow[]> {
  if (!input.accessVerified) return [];
  let session;
  try {
    session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: input.accessVerified, now: input.now });
  } catch (err) {
    if (err instanceof NotFoundError) return [];
    throw err;
  }
  if (session.state !== "sign") return [];
  const documentIds = session.documents.map((doc) => doc.id);
  if (documentIds.length === 0) return [];
  // Relations are not included (the scoped client refuses them), so the boxes and the signers are read by id.
  const scoped = getScopedDb(ctx);
  const values = await scoped.esigningDocumentFieldValue.findMany({
    where: {
      recipientId: { not: input.recipientId },
      signedAt: { not: null },
      signatureFileId: { not: null },
      fieldDefinition: {
        envelopeId: session.envelope.id,
        documentId: { in: documentIds },
        type: { in: ["SIGNATURE", "INITIALS"] },
      },
      recipient: { envelopeId: session.envelope.id, type: "SIGNER", status: "SIGNED", removedAt: null },
    },
    orderBy: [{ signedAt: "asc" }, { id: "asc" }],
  });
  if (values.length === 0) return [];
  const definitions = await scoped.esigningDocumentFieldDefinition.findMany({
    where: { id: { in: values.map((value) => value.fieldDefinitionId) } },
  });
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { id: { in: [...new Set(values.map((value) => value.recipientId))] } },
    select: { id: true, name: true },
  });
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition] as const));
  const nameById = new Map(signers.map((signer) => [signer.id, signer.name] as const));
  return values.flatMap((value) => {
    const definition = definitionById.get(value.fieldDefinitionId);
    const signerName = nameById.get(value.recipientId);
    if (!definition || signerName === undefined || definition.recipientId !== value.recipientId || !value.signatureFileId) return [];
    return [
      {
        fieldId: definition.id,
        documentId: definition.documentId,
        pageNumber: definition.pageNumber,
        xPercent: definition.xPercent,
        yPercent: definition.yPercent,
        widthPercent: definition.widthPercent,
        heightPercent: definition.heightPercent,
        kind: definition.type === "INITIALS" ? "initials" : "signature",
        signerName,
        imageFileId: value.signatureFileId,
      },
    ];
  });
}
