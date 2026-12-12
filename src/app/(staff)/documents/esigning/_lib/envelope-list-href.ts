import type { EnvelopeListParams } from "./read-envelope-list-params";

// The list link for a set of params. Defaults are left out of the URL; changing the tab or search starts at page 1.
export function buildEnvelopeListHref(params: EnvelopeListParams, changes: Partial<EnvelopeListParams> = {}): string {
  const next: EnvelopeListParams = { ...params, ...changes };
  if (changes.tab !== undefined || changes.q !== undefined) next.page = 1;
  const query = new URLSearchParams();
  if (next.tab !== "all") query.set("tab", next.tab);
  if (next.q) query.set("q", next.q);
  if (next.view !== "table") query.set("view", next.view);
  // "Completed on" is a column of the Completed tab only, so another tab drops that sort.
  if (next.sort && (next.sort.key !== "completedAt" || next.tab === "done")) {
    query.set("sort", next.sort.key);
    if (next.sort.dir === "desc") query.set("dir", "desc");
  }
  if (next.page > 1) query.set("page", String(next.page));
  const text = query.toString();
  return text ? "/documents/esigning?" + text : "/documents/esigning";
}
