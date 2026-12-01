// True when state is a successful result that came from a save made on this page, not the result the form started with
// (some forms start from { ok: true } and must not announce a save they never made).
export function isFreshSave(first: unknown, state: { ok?: boolean } | null | undefined): boolean {
  return state?.ok === true && state !== first;
}
