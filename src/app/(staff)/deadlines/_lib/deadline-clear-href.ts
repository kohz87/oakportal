import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { deadlineHref } from "./deadline-href";
import type { DeadlineSearch } from "./parse-deadline-search";

// The page with every filter cleared (view, sort and month stay). Filing types are cleared too unless keepRules is set.
// With a client picked, the link also clears the header company, so the page does not fall back to it.
export function deadlineClearHref(search: DeadlineSearch, keepRules = false): string {
  const changes: Partial<DeadlineSearch> = {
    overdue: undefined,
    unconfirmed: undefined,
    pending: undefined,
    check: undefined,
    status: undefined,
    companyId: undefined,
    ownerId: undefined,
    from: undefined,
    to: undefined,
    deadline: undefined,
    page: 1,
  };
  if (!keepRules) changes.rules = undefined;
  const href = deadlineHref(search, changes);
  return search.companyId ? clearCompanyScopeHref(href) : href;
}
