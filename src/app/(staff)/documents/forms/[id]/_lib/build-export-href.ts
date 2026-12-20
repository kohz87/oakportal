import type { ResponseFilter } from "@/server/forms/responses/response-filter";

// The export download address for the dialog's choices. The dialog's date and tag fields override the page filter's when they are set; "all" does not use the page filter at all. The
// status and search words go only with the current-filters scope; selected rows go as ids.
export function buildExportHref(
  formId: string,
  state: {
    scope: "all" | "filtered" | "selected";
    filter: ResponseFilter;
    ids: string[];
    from: string;
    to: string;
    includeTags: string[];
    excludeTags: string[];
    drafts: boolean;
  },
): string {
  const params = new URLSearchParams();
  params.set("scope", state.scope);
  if (state.scope === "filtered") {
    if (state.filter.status !== "all") params.set("status", state.filter.status);
    if (state.filter.q !== "") params.set("q", state.filter.q);
  }
  if (state.scope !== "selected") {
    // "All" ignores the page's filters; only the dialog's own dates and tags narrow it. "Current filters" starts from the page's.
    const own = state.scope === "all";
    const tags = state.includeTags.length > 0 || own ? state.includeTags : state.filter.tags;
    const notTags = state.excludeTags.length > 0 || own ? state.excludeTags : state.filter.notTags;
    for (const tag of tags) params.append("tag", tag);
    for (const tag of notTags) params.append("notTag", tag);
    const from = state.from !== "" || own ? state.from : (state.filter.from ?? "");
    const to = state.to !== "" || own ? state.to : (state.filter.to ?? "");
    if (from !== "") params.set("from", from);
    if (to !== "") params.set("to", to);
  } else if (state.ids.length > 0) {
    params.set("ids", state.ids.join(","));
  }
  if (state.drafts && state.scope !== "selected") params.set("drafts", "1");
  return "/documents/forms/" + encodeURIComponent(formId) + "/responses/export?" + params.toString();
}
