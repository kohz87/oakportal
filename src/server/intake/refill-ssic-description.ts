import type { ScopedTx } from "@/lib/db/scoped-types";
import { toNullableJson } from "./extraction/to-nullable-json";

// A corrected SSIC code on the review screen: the description beside it is refilled from the workspace's SSIC list, so a new
// code never keeps the old description. A code that is not in the list clears the description (left for review). Returns the new
// description ("" when cleared), or null when there is no description field.
export async function refillSsicDescription(tx: ScopedTx, proposalId: string, code: string): Promise<string | null> {
  const listed = await tx.ssicCode.findFirst({ where: { code, archivedAt: null }, select: { description: true } });
  const field = await tx.proposalField.findFirst({ where: { proposalId, fieldKey: "newCompany.primarySsicDescription" }, select: { id: true } });
  if (!field) return null;
  await tx.proposalField.update({ where: { id: field.id }, data: { incomingValue: toNullableJson(listed?.description ?? null) } });
  return listed?.description ?? "";
}
