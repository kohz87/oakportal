export interface ReconcileInput {
  /** The search text the address holds now. */
  urlText: string;
  /** The text in the box. */
  typed: string;
  /** True while typed text has not reached the address yet (the pause has not ended). */
  pendingEdit: boolean;
}

export interface Reconciled {
  /** The text the box should hold. */
  typed: string;
  /** True when the typed text still has to be applied, on top of the new address. */
  reschedule: boolean;
}

// What the search box does when the address changes from outside (a tab, a link, Back, Clear filters). Nothing typed and
// waiting: the box shows what the address holds, so text never sticks to a view it does not belong to. Something typed and
// waiting: the typing is kept and still applied afterwards, on top of the new address, so a tab click is neither undone nor
// lost.
export function reconcileLiveSearch({ urlText, typed, pendingEdit }: ReconcileInput): Reconciled {
  if (pendingEdit) return { typed, reschedule: true };
  return { typed: urlText, reschedule: false };
}
