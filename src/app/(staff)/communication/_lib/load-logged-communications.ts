import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { COMMUNICATION_CHANNELS } from "@/server/communication/schemas";
import { listCommunications, type ListCommunicationsInput } from "@/server/communication/list-communications";
import { loadIfPermitted } from "../../companies/_lib/load-if-permitted";
import { loadCompanyNames } from "../../_shared/load-company-names";
import { loadEditNotes } from "./load-edit-notes";
import { toCommunicationRows, type CommunicationRow } from "./to-communication-rows";

const NON_EMAIL_CHANNELS = COMMUNICATION_CHANNELS.filter((channel) => channel !== "EMAIL_CHANNEL");

export interface LoggedCommunications {
  rows: CommunicationRow[];
  canLinkCompanies: boolean;
  canEdit: boolean;
  canRemove: boolean;
}

// The calls, meetings and notes (everything except mailbox emails) for the Communication page, a company or a contact's companies,
// ready for LoggedCommunicationTable. Null when the person cannot read communications, so the card is left out.
export async function loadLoggedCommunications(ctx: Ctx, scope: ListCommunicationsInput): Promise<LoggedCommunications | null> {
  // The email channel is left out in the query itself, so the 100-row limit counts only calls, meetings and notes.
  const logged = await loadIfPermitted(() => listCommunications(ctx, { ...scope, channels: NON_EMAIL_CHANNELS }));
  if (logged === null) return null;
  const [names, senders, edits, canLinkCompanies, canEdit, canRemove] = await Promise.all([
    loadCompanyNames(ctx, [...new Set(logged.map((item) => item.companyId))]),
    loadUserNames(ctx, logged.flatMap((item) => (item.fromUserId ? [item.fromUserId] : []))),
    loadEditNotes(ctx, logged.map((item) => item.id)),
    hasPermission(ctx, "companies", "read"),
    hasPermission(ctx, "communication", "update"),
    hasPermission(ctx, "communication", "delete"),
  ]);
  return { rows: toCommunicationRows(logged, names, senders, edits), canLinkCompanies, canEdit, canRemove };
}
