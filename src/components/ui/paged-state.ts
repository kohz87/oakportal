export type PagedState = { page: number; resetKey: string };

// The page a paged list is on: the stored one while its reset key is unchanged, else page 1 under the new key (so going back to an old search does not return to an old page).
export function pagedState(stored: PagedState, resetKey: string): PagedState {
  return stored.resetKey === resetKey ? stored : { page: 1, resetKey };
}
