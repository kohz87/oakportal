import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

const ID_CAP = 1000;

export type CompanyResourceIds = { documentIds: string[]; envelopeIds: string[] };

// The ids of a company's vault documents and e-signing envelopes, for the ones the caller may read. Deleted rows
// stay in, so their history is kept. Capped at the newest ID_CAP of each kind (by creation time), so a very large company
// shows the history of its newest documents and envelopes only.
export async function loadCompanyResourceIds(ctx: Ctx, companyId: string): Promise<CompanyResourceIds> {
  const db = getScopedDb(ctx);
  const [audit, vault, esigning] = await Promise.all([
    hasPermission(ctx, "audit", "read"),
    hasPermission(ctx, "vault", "read"),
    hasPermission(ctx, "esigning", "read"),
  ]);
  const [documents, envelopes] = await Promise.all([
    audit || vault
      ? db.document.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: ID_CAP, select: { id: true } })
      : Promise.resolve([]),
    audit || esigning
      ? db.esigningEnvelope.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: ID_CAP, select: { id: true } })
      : Promise.resolve([]),
  ]);
  return { documentIds: documents.map((row) => row.id), envelopeIds: envelopes.map((row) => row.id) };
}
