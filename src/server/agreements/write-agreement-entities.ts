import type { Ctx } from "@/lib/ctx/types";
import type { AgreementEntity } from "./resolve-agreement-entities";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Replaces the companies of a draft. Items and fee lines reference these rows, so the caller rewrites items after this.
export async function writeAgreementEntities(
  tx: ScopedTx,
  ctx: Ctx,
  agreementId: string,
  entities: readonly AgreementEntity[],
): Promise<Map<string, string>> {
  await tx.serviceAgreementEntity.deleteMany({ where: { agreementId } });
  const ids = new Map<string, string>();
  for (const [displayOrder, entity] of entities.entries()) {
    const row = await tx.serviceAgreementEntity.create({
      data: {
        workspaceId: ctx.workspaceId,
        agreementId,
        companyId: entity.companyId,
        nameSnapshot: entity.name,
        uenSnapshot: entity.uen,
        displayOrder,
      },
      select: { id: true },
    });
    ids.set(entity.companyId, row.id);
  }
  return ids;
}
