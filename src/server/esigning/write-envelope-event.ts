import type { Prisma } from "@/generated/prisma/client";
import type { EsigningEnvelopeEventAction } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "./scoped-tx";

export interface EnvelopeEventInput {
  envelopeId: string;
  action: EsigningEnvelopeEventAction;
  recipientId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

// One row in the envelope audit trail. Metadata must never hold link tokens, hashes or codes.
export async function writeEnvelopeEvent(tx: ScopedTx, ctx: Ctx, input: EnvelopeEventInput): Promise<void> {
  await tx.esigningEnvelopeEvent.create({
    data: {
      workspaceId: ctx.workspaceId,
      envelopeId: input.envelopeId,
      recipientId: input.recipientId ?? null,
      action: input.action,
      ipAddress: ctx.ip ?? null,
      metadata: input.metadata,
    },
  });
}
