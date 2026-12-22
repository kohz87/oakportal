import type { FormSort } from "./read-form-sort";

// The forms list link with its search, status tab and sort, for the pager (which adds ?page=). Defaults are left out.
export function formsListHref(search: string, status: string, sort: FormSort): string {
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (status !== "all") query.set("status", status);
  if (sort !== "updated") query.set("sort", sort);
  const text = query.toString();
  return text ? "/documents/forms?" + text : "/documents/forms";
}
