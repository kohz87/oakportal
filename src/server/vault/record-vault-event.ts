import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/server/companies/scoped-tx";
import type { VaultEventInput } from "./vault-types";

// One history line for a vault document. Call inside the transaction that made the change.
export async function recordVaultEvent(tx: ScopedTx, ctx: Ctx, event: VaultEventInput): Promise<void> {
  await tx.documentStateEvent.create({
    data: {
      workspaceId: ctx.workspaceId,
      processingDocumentId: event.processingDocumentId,
      companyId: event.companyId,
      eventType: event.eventType,
      fromState: event.fromState ?? null,
      toState: event.toState ?? null,
      reason: event.reason ?? null,
      actorUserId: ctx.userId,
    },
  });
}
