import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { clampPage } from "@/lib/sort/clamp-page";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompanyNames } from "./company-names";
import { loadFieldCounts } from "./field-counts";
import { fallbackIntakeTitle } from "./fallback-intake-title";
import { intakeKindOf, type IntakeKind } from "./intake-kind";
import { listIntakeSchema } from "./schemas";
import { readLinkedAutomationName } from "./read-linked-automation-name";

// How many pending items are read to count and order the list. Only their ids and kinds are read, so this is far above any real inbox;
// when it is reached the result says so (capped), and the page says it too.
export const INTAKE_LIST_LIMIT = 5000;

export interface IntakeListItem {
  id: string;
  kind: IntakeKind;
  title: string;
  sourceName: string;
  // Set when an automation linked an item that came from elsewhere.
  linkedByAutomation: string | null;
  createdAt: Date;
  resource: string;
  companyName: string | null;
  fieldCount: number;
}

export interface IntakeListResult {
  counts: Record<"ALL" | IntakeKind, number>;
  /** The items of the page (all of them when no limit is given). */
  items: IntakeListItem[];
  /** How many items the source filter leaves, over all pages. */
  total: number;
  /** The page that was read (a page past the end reads the last page). */
  page: number;
  /** True when more items are waiting than were read, so the counts are of the newest ones only. */
  capped: boolean;
}

// Pending intake items, newest first, with the count per source. Counts cover the whole pending list (up to the limit); the items are
// filtered by source when one is given and cut into pages when a limit is given. Only the ids and kinds of all of them are read: the
// titles, company names, field counts and changes are read for the page alone. The order ends on the id, so none repeats between pages.
export async function listIntakeItems(ctx: Ctx, input: unknown = {}): Promise<IntakeListResult> {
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
    select: { id: true, createdAt: true, source: true, sourceKind: true, sourceName: true, resource: true, title: true, companyId: true, changes: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const [names, fieldCounts] = await Promise.all([
    loadCompanyNames(ctx, rows.flatMap((row) => (row.companyId ? [row.companyId] : []))),
    loadFieldCounts(ctx, ids),
  ]);
  const items: IntakeListItem[] = ids.flatMap((id) => {
    const row = byId.get(id);
    if (!row) return [];
    return [
      {
        id: row.id,
        kind: intakeKindOf(row),
        // Titles and source names can carry a file name with an ID number in it: shown masked.
        title: maskIdText(row.title ?? fallbackIntakeTitle(row.resource)),
        sourceName: maskIdText(row.sourceName),
        linkedByAutomation: row.source === "AUTOMATION" ? null : readLinkedAutomationName(row.changes),
        createdAt: row.createdAt,
        resource: row.resource,
        companyName: row.companyId ? (names.get(row.companyId) ?? null) : null,
        fieldCount: fieldCounts.get(row.id) ?? 0,
      },
    ];
  });
  return { counts, items, total: wanted.length, page, capped: light.length === INTAKE_LIST_LIMIT };
}
