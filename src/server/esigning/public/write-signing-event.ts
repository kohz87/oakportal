import type { EsigningEnvelopeEventAction, Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { Ctx } from "@/lib/ctx/types";

export interface SigningEventInput {
  envelopeId: string;
  recipientId: string | null;
  action: EsigningEnvelopeEventAction;
  ip: string | null;
  userAgent: string | null;
  metadata?: Prisma.InputJsonValue;
}

// One audit-trail row for the envelope, written inside the caller's transaction.
export async function writeSigningEvent(tx: ScopedTx, ctx: Ctx, input: SigningEventInput): Promise<void> {
  await tx.esigningEnvelopeEvent.create({
    data: {
      workspaceId: ctx.workspaceId,
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: input.action,
      ipAddress: input.ip,
      userAgent: input.userAgent,
      metadata: input.metadata,
    },
  });
}
