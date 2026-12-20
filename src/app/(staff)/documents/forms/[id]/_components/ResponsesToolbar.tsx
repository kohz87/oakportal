import type { ReactNode } from "react";
import { ActiveFilterChips, type ActiveFilterItem } from "@/components/ui/ActiveFilterChips";
import { Button } from "@/components/ui/Button";
import { cx } from "@/components/ui/cx";
import { RESPONSE_STATUS_FILTERS, type ResponseFilter } from "@/server/forms/responses/response-filter";
import { buildResponsesHref } from "../_lib/build-responses-href";
import { filterDateText } from "../_lib/filter-date-text";
import { RESPONSE_STATUS_WORDS } from "../_lib/response-status-words";

// The responses list's toolbar: the search box (a plain GET form, so it works with script off), the status chips as links, the active filters
// with Clear, and the export button slot. Every filter rides in the address.
export function ResponsesToolbar({ formId, filter, exportSlot }: { formId: string; filter: ResponseFilter; exportSlot?: ReactNode }) {
  const withFilter = (patch: Partial<ResponseFilter>): ResponseFilter => ({ ...filter, ...patch });
  const items: ActiveFilterItem[] = [];
  if (filter.status !== "all") items.push({ key: "status", label: "Status: " + RESPONSE_STATUS_WORDS[filter.status], href: buildResponsesHref(formId, withFilter({ status: "all" })) });
  if (filter.q !== "") items.push({ key: "q", label: "Search: " + filter.q, href: buildResponsesHref(formId, withFilter({ q: "" })) });
  for (const tag of filter.tags) {
    items.push({ key: "tag:" + tag, label: "Tag: " + tag, href: buildResponsesHref(formId, withFilter({ tags: filter.tags.filter((t) => t !== tag) })) });
  }
  for (const tag of filter.notTags) {
    items.push({ key: "notTag:" + tag, label: "Not tagged: " + tag, href: buildResponsesHref(formId, withFilter({ notTags: filter.notTags.filter((t) => t !== tag) })) });
  }
  if (filter.from) items.push({ key: "from", label: "From " + filterDateText(filter.from), href: buildResponsesHref(formId, withFilter({ from: null })) });
  if (filter.to) items.push({ key: "to", label: "To " + filterDateText(filter.to), href: buildResponsesHref(formId, withFilter({ to: null })) });
  const clearHref = buildResponsesHref(formId, { status: "all", q: "", tags: [], notTags: [], from: null, to: null });
  return (
    <div className="responses-toolbar">
      <form method="get" role="search" className="responses-search">
        <input type="hidden" name="tab" value="responses" />
        {filter.status !== "all" ? <input type="hidden" name="status" value={filter.status} /> : null}
        {filter.tags.map((tag) => (
          <input key={"tag:" + tag} type="hidden" name="tag" value={tag} />
        ))}
        {filter.notTags.map((tag) => (
          <input key={"notTag:" + tag} type="hidden" name="notTag" value={tag} />
        ))}
        {filter.from ? <input type="hidden" name="from" value={filter.from} /> : null}
        {filter.to ? <input type="hidden" name="to" value={filter.to} /> : null}
        <label className="sr-only" htmlFor="responses-search">
          Search responses
        </label>
        <input
          id="responses-search"
          className="input"
          name="q"
          type="search"
          defaultValue={filter.q}
          maxLength={120}
          placeholder="Search by name, email, company, tag or reference"
        />
        <Button type="submit">Search</Button>
      </form>
      <nav aria-label="Filter by status" className="responses-status-chips">
        {RESPONSE_STATUS_FILTERS.map((status) => {
          const active = filter.status === status;
          return (
            <a
              key={status}
              href={buildResponsesHref(formId, withFilter({ status }))}
              aria-current={active ? "page" : undefined}
              className={cx("chip", active && "on")}
            >
              {RESPONSE_STATUS_WORDS[status]}
            </a>
          );
        })}
      </nav>
      {exportSlot}
      <ActiveFilterChips items={items} clearHref={items.length > 0 ? clearHref : undefined} />
    </div>
  );
}
