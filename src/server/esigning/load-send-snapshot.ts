import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isMailOff } from "@/lib/mail/is-mail-off";
import { findUnsureSigners } from "./anchors/find-unsure-signers";
import { signerUnsureMessage } from "./anchors/signer-unsure-message";
import { checkGeneratedSources, type EnvelopeSource } from "./check-generated-sources";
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
): Promise<SendSnapshot & { documents: EnvelopeSource[] }> {
  const scoped = getScopedDb(ctx);
  const [company, documents, recipients, fields, unsure, mailOff] = await Promise.all([
    envelope.companyId ? scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true, deletedAt: true } }) : null,
    checkGeneratedSources(ctx, envelope.id),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id, removedAt: null },
      select: { id: true, name: true, type: true, email: true, role: true, requiresAccessCode: true, signingOrder: true, signingGroup: true },
      orderBy: { createdAt: "asc" },
    }),
    scoped.esigningDocumentFieldDefinition.findMany({
      where: { envelopeId: envelope.id, recipient: { removedAt: null } },
      select: { recipientId: true, documentId: true, type: true },
    }),
    findUnsureSigners(scoped, envelope.id),
    isMailOff(ctx),
  ]);
  return {
    status: envelope.status,
    signingOrder: envelope.signingOrder,
    deliveryMethod: envelope.deliveryMethod,
    expiryDays: envelope.expiryDays,
    expiresAt: envelope.expiresAt,
    title: envelope.title,
    companyName: company?.name ?? null,
    companyDeleted: Boolean(company?.deletedAt),
    mailOff,
    documents,
    recipients,
    fields,
    unsure: unsure.map(({ recipientId, block }) => ({ recipientId, envelopeDocumentId: block.documentId, message: signerUnsureMessage(block) })),
  };
}
