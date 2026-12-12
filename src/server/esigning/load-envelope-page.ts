import { getScopedDb } from "@/lib/db/scoped";
import type { SortState } from "@/lib/sort/sort-types";
import { sortEnvelopeIds } from "./sort-envelope-ids";

export const ENVELOPE_PAGE_SIZE = 50;

// One page of envelope rows: the newest first, or in a column's order when a sort is given. The rows come back in that order.
export async function loadEnvelopePage(scoped: ReturnType<typeof getScopedDb>, where: object, page: number, sort: SortState | undefined, now: Date) {
  const select = { id: true, title: true, status: true, expiresAt: true, companyId: true, createdAt: true, completedAt: true, signingOrder: true, deliveryMethod: true, voidedAt: true, reminderFrequencyDays: true, reminderMaxCount: true, expiryWarningDays: true, certificateId: true, currentArtifactVersion: true, pdfGenerationStatus: true } as const;
  if (!sort) {
    return scoped.esigningEnvelope.findMany({
      where: where as never,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * ENVELOPE_PAGE_SIZE,
      take: ENVELOPE_PAGE_SIZE,
      select,
    });
  }
  const ids = await sortEnvelopeIds(scoped, where, sort, page, ENVELOPE_PAGE_SIZE, now);
  const found = await scoped.esigningEnvelope.findMany({ where: { id: { in: ids } }, select });
  const byId = new Map(found.map((row) => [row.id, row]));
  return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
}
