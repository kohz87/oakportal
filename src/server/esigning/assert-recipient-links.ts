import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import type { z } from "zod";
import type { setEnvelopeRecipientsSchema } from "./schemas";

type ParsedRecipient = z.output<typeof setEnvelopeRecipientsSchema>["recipients"][number];

// Every document a signer is set to sign must be in this envelope; a contact or officer must exist in this workspace.
export async function assertRecipientLinks(ctx: Ctx, envelopeId: string, recipients: ParsedRecipient[]): Promise<void> {
  const scoped = getScopedDb(ctx);
  const documents = await scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { id: true } });
  const documentIds = new Set(documents.map((document) => document.id));
  for (const recipient of recipients) {
    if (recipient.documentIds.some((documentId) => !documentIds.has(documentId))) {
      throw new ValidationError("A signer is set to sign a document that is not in this envelope.", {
        documentIds: ["Remove documents that are not in the envelope."],
      });
    }
    if (recipient.contactId) {
      const contact = await scoped.contact.findFirst({ where: { id: recipient.contactId }, select: { id: true } });
      if (!contact) throw new ValidationError("A contact could not be found.", { contactId: ["Contact not found."] });
    }
    if (recipient.officerId) {
      const officer = await scoped.companyOfficer.findFirst({ where: { id: recipient.officerId }, select: { id: true } });
      if (!officer) throw new ValidationError("An officer could not be found.", { officerId: ["Officer not found."] });
    }
  }
}
