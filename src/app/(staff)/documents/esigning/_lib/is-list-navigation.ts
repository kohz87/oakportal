// True when a link goes to the envelope list with different parameters from the current address, so the list has to load again.
// Parameters are compared as a set, so their order and the encoding of a space do not count as a change.
export function isListNavigation(href: string, currentSearch: string): boolean {
  const target = new URL(href, "http://list.invalid");
  if (target.pathname !== "/documents/esigning") return false;
  const normalise = (params: URLSearchParams) => {
    params.sort();
    return params.toString();
  };
  return (
    normalise(new URLSearchParams(target.search)) !==
    normalise(new URLSearchParams(currentSearch))
  );
}
