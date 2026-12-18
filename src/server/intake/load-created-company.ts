import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { asRecord } from "./as-record";

// After a new company was created from an intake item: its id, and whether the BizFile ended up filed under it.
// Null when the item did not create a company. The proposal points at the company once the filing step ran; the UEN is the fallback.
export async function loadCreatedCompany(ctx: Ctx, proposalId: string): Promise<{ companyId: string; filed: boolean } | null> {
  await requirePermission(ctx, "intake", "read");
  const scoped = getScopedDb(ctx);
  const proposal = await scoped.proposal.findFirst({ where: { id: proposalId }, select: { companyId: true, changes: true, resource: true } });
  if (!proposal || proposal.resource !== "companies") return null;
  const changes = asRecord(proposal.changes);
  if (changes?.op !== "createCompany") return null;
  let companyId = proposal.companyId;
  if (!companyId && typeof changes.uen === "string") {
    companyId = (await scoped.company.findFirst({ where: { uen: changes.uen, deletedAt: null }, select: { id: true } }))?.id ?? null;
  }
  if (!companyId) return null;
  const documentId = changes.documentId;
  if (typeof documentId !== "string") return { companyId, filed: true };
  const document = await scoped.document.findFirst({ where: { id: documentId }, select: { companyId: true } });
  return { companyId, filed: document?.companyId === companyId };
}
