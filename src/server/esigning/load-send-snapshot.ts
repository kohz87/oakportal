import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { SendSnapshot } from "./find-send-problems";

// Everything the send rules look at, read in one place.
export async function loadSendSnapshot(
  ctx: Ctx,
  envelope: {
    id: string;
    status: string;
    signingOrder: string;
    deliveryMethod: string;
    expiryDays: number | null;
    expiresAt: Date | null;
    title?: string;
    companyId?: string | null;
  },
): Promise<SendSnapshot> {
  const scoped = getScopedDb(ctx);
  const [company, documents, recipients, assignments, fields] = await Promise.all([
    envelope.companyId ? scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true } }) : null,
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, fileName: true },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, removedAt: null },
      select: { id: true, name: true, type: true, email: true, role: true, requiresAccessCode: true, signingOrder: true, signingGroup: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.esigningRecipientDocument.findMany({
      where: { envelopeId: envelope.id, recipient: { removedAt: null } },
      select: { recipientId: true, documentId: true },
    }),
    scoped.esigningDocumentFieldDefinition.findMany({
      where: { envelopeId: envelope.id, recipient: { removedAt: null } },
      select: { recipientId: true, documentId: true, type: true },
    }),
  ]);
  return {
    status: envelope.status,
    signingOrder: envelope.signingOrder,
    deliveryMethod: envelope.deliveryMethod,
    expiryDays: envelope.expiryDays,
    expiresAt: envelope.expiresAt,
    title: envelope.title,
    companyName: company?.name ?? null,
    documents,
    recipients,
    assignments,
    fields,
  };
}
