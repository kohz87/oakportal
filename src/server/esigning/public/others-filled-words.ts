import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FINAL_VALUE_WHERE } from "./draft-value-where";

// True when somebody who has signed filled in words or a tick on one of these documents, so the next signer must see the pages before signing. It
// says only that, never who or what. A signature, initials or the date of signing alone does not count: they are part of every signature.
export async function othersFilledWords(ctx: Ctx, input: { envelopeId: string; recipientId: string; documentIds: string[] }): Promise<boolean> {
  const count = await getScopedDb(ctx).esigningDocumentFieldValue.count({
    where: {
      recipientId: { not: input.recipientId },
      recipient: { ...FINAL_VALUE_WHERE.recipient, envelopeId: input.envelopeId, type: "SIGNER", removedAt: null },
      signatureFileId: null,
      // A box left empty has no words, and one not ticked is stored as something other than "on".
      OR: [
        { value: { notIn: [""] }, fieldDefinition: { documentId: { in: input.documentIds }, type: { notIn: ["SIGNATURE", "INITIALS", "DATE_SIGNED", "CHECKBOX"] } } },
        { value: "on", fieldDefinition: { documentId: { in: input.documentIds }, type: "CHECKBOX" } },
      ],
    },
  });
  return count > 0;
}
