import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { isMyTurn, type SigningOrderMode } from "./is-my-turn";

// True when somebody else whose turn it is as well still has boxes to type in or tick on one of these documents. It names nobody and says nothing of what
// they fill in. Our own failure gives false: the line it shows is a courtesy.
export async function othersStillFilling(ctx: Ctx, input: { envelopeId: string; recipientId: string; documentIds: string[] }): Promise<boolean> {
  try {
    const scoped = getScopedDb(ctx);
    const [envelope, everyone] = await Promise.all([
      scoped.esigningEnvelope.findFirst({ where: { id: input.envelopeId }, select: { signingOrder: true } }),
      scoped.esigningEnvelopeRecipient.findMany({
        where: { envelopeId: input.envelopeId },
        select: { id: true, type: true, status: true, signingOrder: true, signingGroup: true, removedAt: true },
      }),
    ]);
    if (!envelope) return false;
    const open = everyone.filter((one) => one.id !== input.recipientId && isMyTurn(everyone, one, envelope.signingOrder as SigningOrderMode));
    if (open.length === 0) return false;
    const boxes = await scoped.esigningDocumentFieldDefinition.count({
      where: { recipientId: { in: open.map((one) => one.id) }, documentId: { in: input.documentIds }, type: { in: ["TEXT", "NAME", "COMPANY", "TITLE", "CHECKBOX"] } },
    });
    return boxes > 0;
  } catch (err) {
    logUnexpectedError("Could not tell whether others are still filling in", err);
    return false;
  }
}
