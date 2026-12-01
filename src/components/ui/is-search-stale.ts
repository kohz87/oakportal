// True while the results on screen do not match the text in the search box: the person has typed something the address does not
// hold yet, or the page is still loading the answer. Spaces at the ends do not count.
export function isSearchStale(typed: string, inAddress: string, loading: boolean): boolean {
  return typed.trim() !== inAddress.trim() || loading;
}
