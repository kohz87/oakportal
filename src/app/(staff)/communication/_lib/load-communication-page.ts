import type { Ctx } from "@/lib/ctx/types";
import { clampPage } from "@/lib/sort/clamp-page";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { countCommunications } from "@/server/communication/count-communications";
import { listCommunicationKeys } from "@/server/communication/list-communication-keys";
import { listCommunications, type ListCommunicationsInput } from "@/server/communication/list-communications";
import { loadCompanyNames } from "../../_shared/load-company-names";
import { communicationSortValue } from "./communication-sort-value";

// One page of a communication list, with how many there are in all and the page really read (a page past the end reads the last page).
// Without a sort the database cuts the page; with one the whole match is put in order first (only its sort fields are read), then
// the page's rows are read in full, so a sort covers every page and not just the one on screen.
export async function loadCommunicationPage(ctx: Ctx, scope: ListCommunicationsInput, view: { sort?: SortState; page: number; size: number }) {
  const total = await countCommunications(ctx, scope);
  const page = clampPage(view.page, total, view.size);
  if (!view.sort) return { total, page, items: await listCommunications(ctx, { ...scope, page, limit: view.size }) };
  const keys = await listCommunicationKeys(ctx, scope);
  const [companyNames, senderNames] = await Promise.all([
    loadCompanyNames(ctx, keys.map((key) => key.companyId)),
    loadUserNames(ctx, keys.flatMap((key) => (key.fromUserId ? [key.fromUserId] : []))),
  ]);
  const sorted = sortRows(keys, view.sort, (key, name) => communicationSortValue(key, name, companyNames, senderNames));
  const ids = paginateRows(sorted, page, view.size).map((key) => key.id);
  const found = ids.length > 0 ? await listCommunications(ctx, { ...scope, ids, page: 1, limit: view.size }) : [];
  return { total, page, items: ids.flatMap((id) => found.filter((item) => item.id === id)) };
}
