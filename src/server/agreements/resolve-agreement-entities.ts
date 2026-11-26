import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";

export type AgreementEntity = { companyId: string; name: string; uen: string };

// The companies an agreement covers: the primary company first, then the related ones, each live in this workspace.
export async function resolveAgreementEntities(
  ctx: Ctx,
  primaryCompanyId: string,
  relatedCompanyIds: readonly string[],
): Promise<AgreementEntity[]> {
  const ids = [...new Set([primaryCompanyId, ...relatedCompanyIds])];
  const rows = await getScopedDb(ctx).company.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, name: true, uen: true },
  });
  if (rows.length !== ids.length) {
    throw new ValidationError("Choose companies in this workspace.", { relatedCompanyIds: ["A company could not be found."] });
  }
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => {
    const row = byId.get(id);
    if (!row) throw new ValidationError("Choose companies in this workspace.");
    return { companyId: row.id, name: row.name, uen: row.uen };
  });
}
