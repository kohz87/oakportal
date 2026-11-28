// True when staff have put work into an open deadline: a manual date, notes, or a linked task. Such a deadline is never
// cancelled by a re-plan. (The owner and responsibility columns are not signals: the importer fills them in bulk.)
export function isWorkedOnDeadline(row: { dateOverridden: boolean; notes: string | null }, hasLinkedTask: boolean): boolean {
  return row.dateOverridden || (row.notes ?? "").trim().length > 0 || hasLinkedTask;
}
