import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompanyNames } from "./company-names";
import { loadFieldCounts } from "./field-counts";
import { fallbackIntakeTitle } from "./fallback-intake-title";
import { intakeKindOf, type IntakeKind } from "./intake-kind";
import { listIntakeSchema } from "./schemas";

export const INTAKE_LIST_LIMIT = 500;

export interface IntakeListItem {
  id: string;
  kind: IntakeKind;
  title: string;
  sourceName: string;
  createdAt: Date;
  resource: string;
  companyName: string | null;
  fieldCount: number;
}

export interface IntakeListResult {
  counts: Record<"ALL" | IntakeKind, number>;
  items: IntakeListItem[];
}

// Pending intake items, newest first, with the count per source. Counts cover the whole pending list (up to the limit);
// the items are filtered by source when one is given.
export async function listIntakeItems(ctx: Ctx, input: unknown = {}): Promise<IntakeListResult> {
  const { kind } = parseOrThrow(listIntakeSchema, input);
  await requirePermission(ctx, "intake", "read");
  const rows = await getScopedDb(ctx).proposal.findMany({
    where: { status: "PENDING" },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: INTAKE_LIST_LIMIT,
    select: { id: true, createdAt: true, source: true, sourceKind: true, sourceName: true, resource: true, title: true, companyId: true },
  });
  const [names, fieldCounts] = await Promise.all([
    loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : []))),
    loadFieldCounts(ctx, rows.map((row) => row.id)),
  ]);
  const counts: Record<"ALL" | IntakeKind, number> = { ALL: 0, FORM: 0, BIZFILE: 0, DOCUMENT: 0, EMAIL: 0, AGENT: 0 };
  const items: IntakeListItem[] = [];
  for (const row of rows) {
    const rowKind = intakeKindOf(row);
    counts.ALL += 1;
    counts[rowKind] += 1;
    if (kind && rowKind !== kind) continue;
    items.push({
      id: row.id,
      kind: rowKind,
      // Titles and source names can carry a file name with an ID number in it: shown masked.
      title: maskIdText(row.title ?? fallbackIntakeTitle(row.resource)),
      sourceName: maskIdText(row.sourceName),
      createdAt: row.createdAt,
      resource: row.resource,
      companyName: row.companyId ? (names.get(row.companyId) ?? null) : null,
      fieldCount: fieldCounts.get(row.id) ?? 0,
    });
  }
  return { counts, items };
}
