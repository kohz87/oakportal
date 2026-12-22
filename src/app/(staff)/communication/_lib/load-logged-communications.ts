import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { COMMUNICATION_CHANNELS } from "@/server/communication/schemas";
import type { SortState } from "@/lib/sort/sort-types";
import type { ListCommunicationsInput } from "@/server/communication/list-communications";
import { loadIfPermitted } from "../../companies/_lib/load-if-permitted";
import { loadCompanyNames } from "../../_shared/load-company-names";
import { loadCommunicationPage } from "./load-communication-page";
import { loadEditNotes } from "./load-edit-notes";
import { toCommunicationRows, type CommunicationRow } from "./to-communication-rows";

const NON_EMAIL_CHANNELS = COMMUNICATION_CHANNELS.filter((channel) => channel !== "EMAIL_CHANNEL");

export interface LoggedCommunications {
  rows: CommunicationRow[];
  canLinkCompanies: boolean;
  canEdit: boolean;
  canRemove: boolean;
  /** How many entries there are in all, over every page. */
  total: number;
  /** The page the rows are of. */
  page: number;
}

// The Communication page cuts 50 to a page and can sort; a company or contact page shows its newest 100 (and says when there are more).
const DEFAULT_VIEW = { page: 1, size: 100 };

// One page of the calls, meetings and notes (everything except mailbox emails) for the Communication page, a company or a contact's
// companies, ready for LoggedCommunicationTable. Null when the person cannot read communications, so the card is left out.
export async function loadLoggedCommunications(ctx: Ctx, scope: ListCommunicationsInput, view: { sort?: SortState; page: number; size: number } = DEFAULT_VIEW): Promise<LoggedCommunications | null> {
  // The email channel is left out in the query itself, so the page counts only calls, meetings and notes.
  const found = await loadIfPermitted(() => loadCommunicationPage(ctx, { ...scope, channels: NON_EMAIL_CHANNELS }, view));
  if (found === null) return null;
  const logged = found.items;
  const [names, senders, edits, canLinkCompanies, canEdit, canRemove] = await Promise.all([
    loadCompanyNames(ctx, [...new Set(logged.map((item) => item.companyId))]),
    loadUserNames(ctx, logged.flatMap((item) => (item.fromUserId ? [item.fromUserId] : []))),
    loadEditNotes(ctx, logged.map((item) => item.id)),
    hasPermission(ctx, "companies", "read"),
    hasPermission(ctx, "communication", "update"),
    hasPermission(ctx, "communication", "delete"),
  ]);
  return { rows: toCommunicationRows(logged, names, senders, edits), canLinkCompanies, canEdit, canRemove, total: found.total, page: found.page };
}
