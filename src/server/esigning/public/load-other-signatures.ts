import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { FINAL_VALUE_WHERE } from "./draft-value-where";
import { loadSigningSession } from "./load-signing-session";
import { printedFieldText } from "./printed-field-text";
import { sanitizePdfText } from "./sanitize-pdf-text";

// One box another signer has filled and signed, as the page for this signer may show it: a picture, or the words as the signed PDF prints them.
export type OtherSignatureRow = {
  fieldId: string;
  documentId: string;
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  signerName: string;
} & (
  | { kind: "signature" | "initials"; imageFileId: string } // the file id is server only: never pass it to a client component
  | { kind: "text"; text: string }
);

// Other signers' signatures, initials, words, ticks and dates on the documents this signer may see. Nothing is given before the access code is passed,
// and nothing unless the page is in the sign state. Only the final values of other people who have signed and are still on the envelope are listed, and
// never the name of a box.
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
      fieldDefinition: {
        envelopeId: session.envelope.id,
        documentId: { in: documentIds },
      },
      recipient: { ...FINAL_VALUE_WHERE.recipient, envelopeId: session.envelope.id, type: "SIGNER", removedAt: null },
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
  return values.flatMap((value): OtherSignatureRow[] => {
    const definition = definitionById.get(value.fieldDefinitionId);
    const signerName = nameById.get(value.recipientId);
    if (!definition || signerName === undefined || definition.recipientId !== value.recipientId) return [];
    const box = {
      fieldId: definition.id,
      documentId: definition.documentId,
      pageNumber: definition.pageNumber,
      xPercent: definition.xPercent,
      yPercent: definition.yPercent,
      widthPercent: definition.widthPercent,
      heightPercent: definition.heightPercent,
      signerName,
    };
    if (value.signatureFileId) return [{ ...box, kind: definition.type === "INITIALS" ? "initials" : "signature", imageFileId: value.signatureFileId }];
    const text = sanitizePdfText(printedFieldText(definition.type, value.value));
    return text.trim() === "" ? [] : [{ ...box, kind: "text", text }];
  });
}
