import type { Ctx } from "@/lib/ctx/types";
import type { SortState } from "@/lib/sort/sort-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { ListCommunicationsInput } from "@/server/communication/list-communications";
import { loadCompanyNames } from "../../_shared/load-company-names";
import { loadCommunicationPage } from "./load-communication-page";
import { toCommunicationRows } from "./to-communication-rows";

// One page of the matched emails for the Communication page, ready for its table, with the total over all pages.
export async function loadMatchedEmails(ctx: Ctx, scope: ListCommunicationsInput, view: { sort?: SortState; page: number; size: number }) {
  const { items, total, page } = await loadCommunicationPage(ctx, { ...scope, channel: "EMAIL_CHANNEL" }, view);
  const [names, senders] = await Promise.all([
    loadCompanyNames(ctx, items.map((item) => item.companyId)),
    loadUserNames(ctx, items.flatMap((item) => (item.fromUserId ? [item.fromUserId] : []))),
  ]);
  return { rows: toCommunicationRows(items, names, senders), total, page };
}
