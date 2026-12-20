import type { ResponseFilter } from "@/server/forms/responses/response-filter";

// The responses tab of a form with its filter in the address. Defaults are left out, so a plain list has a plain address.
export function buildResponsesHref(formId: string, filter: ResponseFilter, extra?: { page?: number; size?: number }): string {
  const params = new URLSearchParams();
  params.set("tab", "responses");
  if (filter.status !== "all") params.set("status", filter.status);
  if (filter.q !== "") params.set("q", filter.q);
  for (const tag of filter.tags) params.append("tag", tag);
  for (const tag of filter.notTags) params.append("notTag", tag);
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (extra?.page !== undefined && extra.page > 1) params.set("page", String(extra.page));
  if (extra?.size !== undefined && extra.size !== 50) params.set("size", String(extra.size));
  return "/documents/forms/" + encodeURIComponent(formId) + "?" + params.toString();
}
