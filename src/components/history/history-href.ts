import type { HistoryView } from "./history-types";

// The address of one view of a history page. readHistoryView reads it back.
export function historyHref(baseHref: string, view: HistoryView): string {
  return baseHref + "?" + new URLSearchParams({ version: String(view.selected), with: String(view.compared), page: String(view.page), show: view.show }).toString();
}
