// True when the search text is in the service name, the company name or the UEN, ignoring case. No text matches all.
export function matchesServiceSearch(q: string | undefined, fields: { serviceName: string; companyName: string; uen: string }): boolean {
  const needle = q?.trim().toLowerCase();
  if (!needle) return true;
  return [fields.serviceName, fields.companyName, fields.uen].some((text) => text.toLowerCase().includes(needle));
}
