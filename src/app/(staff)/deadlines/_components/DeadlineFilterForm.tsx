"use client";

import { Button, type SelectOption, MoreMenu } from "@/components/ui";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineFilterFields } from "./DeadlineFilterFields";

export interface DeadlineFilterFormProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// The status, client, owner and date filters sit behind a "..." menu after the view switch (the mockup has no Filters pill).
// The filters live in the address bar, so a filtered view can be bookmarked and shared; without JavaScript the noscript
// form does the same with a plain GET.
export function DeadlineFilterForm({ search, companies, owners }: DeadlineFilterFormProps) {
  return (
    <>
      <MoreMenu label="More filters">
        {() => (
          <div className="stack">
            <DeadlineFilterFields search={search} companies={companies} owners={owners} />
          </div>
        )}
      </MoreMenu>
      <noscript>
        <form method="get" action="/deadlines" className="work-filter" aria-label="Filter deadlines">
          <input type="hidden" name="view" value={search.view} />
          {search.overdue ? <input type="hidden" name="overdue" value="1" /> : null}
          <DeadlineFilterFields search={search} companies={companies} owners={owners} />
          <Button type="submit">Apply filters</Button>
        </form>
      </noscript>
    </>
  );
}
