import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clampPage } from "@/lib/sort/clamp-page";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadFieldCounts } from "./field-counts";
import { intakeKindOf, type IntakeKind } from "./intake-kind";
import { listIntakeSchema } from "./schemas";

// How many pending items are read to count and order the list. Only their ids and kinds are read, so this is far above any real inbox;
// when it is reached the result says so (capped), and the page says it too.
export const INTAKE_LIST_LIMIT = 5000;

// Pending intake items as stored, newest first, with the count per source. Counts cover the whole pending list (up to the limit); the items
// are filtered by source when one is given and cut into pages when a limit is given. Only the ids and kinds of all of them are read: the
// titles, field counts and changes are read for the page alone. The order ends on the id, so none repeats between pages.
export async function readIntakePage(ctx: Ctx, input: unknown = {}) {
  const { kind, page: givenPage, limit, focusId } = parseOrThrow(listIntakeSchema, input);
  await requirePermission(ctx, "intake", "read");
  const db = getScopedDb(ctx);
  const light = await db.proposal.findMany({
    where: { status: "PENDING" },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: INTAKE_LIST_LIMIT,
    select: { id: true, source: true, sourceKind: true },
  });
  const counts: Record<"ALL" | IntakeKind, number> = { ALL: 0, FORM: 0, BIZFILE: 0, DOCUMENT: 0, EMAIL: 0, AGENT: 0, AUTOMATION: 0 };
  const wanted: string[] = [];
  for (const row of light) {
    const rowKind = intakeKindOf(row);
    counts.ALL += 1;
    counts[rowKind] += 1;
    if (!kind || rowKind === kind) wanted.push(row.id);
  }
  const size = limit ?? Math.max(1, wanted.length);
  // A link to one item (and no page) opens the page that holds it.
  const at = focusId && givenPage === undefined ? wanted.indexOf(focusId) : -1;
  const page = clampPage(at >= 0 ? Math.floor(at / size) + 1 : (givenPage ?? 1), wanted.length, size);
  const ids = wanted.slice((page - 1) * size, page * size);
  const rows = await db.proposal.findMany({
    where: { id: { in: ids } },
    select: { id: true, createdAt: true, source: true, sourceKind: true, sourceName: true, resource: true, title: true, companyId: true, contactId: true, changes: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const fieldCounts = await loadFieldCounts(ctx, ids);
  return {
    counts,
    rows: ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [{ ...row, kind: intakeKindOf(row), fieldCount: fieldCounts.get(id) ?? 0 }] : [];
    }),
    total: wanted.length,
    page,
    capped: light.length === INTAKE_LIST_LIMIT,
  };
}
