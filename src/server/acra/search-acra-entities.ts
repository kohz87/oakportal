import type { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ACRA_SORT_KEYS } from "./acra-sort-keys";
import { buildAcraWhere } from "./build-acra-where";
import { ACRA_COUNT_CAP, countAcraMatches } from "./count-acra-matches";
import { readAcraPageRows } from "./read-acra-page-rows";
import { acraSearchSchema } from "./schemas";

export type AcraSearchInput = z.input<typeof acraSearchSchema>;

export const ACRA_PAGE_SIZE = 50;

// One page of the ACRA register: entity names that contain the query, or UENs that start with it (all of it with no query), 50 a page in
// the order of the sort (by name when there is none; only the keys in ACRA_SORT_KEYS sort). A page past the end reads as the last page.
// total is the match count (with no search the sync's count until the last page; a search counts up to 2,000 and sets more when it stopped there).
export async function searchAcraEntities(ctx: Ctx, input: AcraSearchInput) {
  const { query, page, sort } = parseOrThrow(acraSearchSchema, input);
  await requirePermission(ctx, "acra", "read");
  const where = buildAcraWhere(query);
  const { total, more } = await countAcraMatches(ctx, query, where, page, ACRA_PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(total / ACRA_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const allowed = sort && (ACRA_SORT_KEYS as readonly string[]).includes(sort.key) ? sort : undefined;
  const rows = await readAcraPageRows(ctx, where, allowed, (current - 1) * ACRA_PAGE_SIZE, ACRA_PAGE_SIZE);
  return { rows, total, more: more && total >= ACRA_COUNT_CAP, page: current };
}
