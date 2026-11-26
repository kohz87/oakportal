// Builds the contacts list address for a search and a type filter. Empty values are left out of the URL.
export function contactListHref(input: { search?: string; type?: string }): string {
  const params = new URLSearchParams();
  const search = input.search?.trim();
  if (search) params.set("q", search);
  if (input.type) params.set("type", input.type);
  const query = params.toString();
  return query ? "/contacts?" + query : "/contacts";
}
