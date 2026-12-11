import type { SelectOption } from "@/components/ui";
import { describeEmpty, type EmptyDescription } from "@/components/ui/describe-empty";
import { deadlineFilterItems } from "./deadline-filter-items";
import { FILING_CHIPS } from "./filing-chips";
import type { DeadlineSearch } from "./parse-deadline-search";

// The words for an empty deadline list, naming only the filters that are really in effect for this view.
export function deadlineEmpty(search: DeadlineSearch, companies: SelectOption[], owners: SelectOption[]): EmptyDescription {
  const items = deadlineFilterItems(search, companies, owners).filter((item) => {
    if (item.key !== "status") return true;
    // The workload always shows open deadlines, and the matrix only uses Open and Filed.
    if (search.view === "workload") return false;
    if (search.view === "matrix") return search.status === "OPEN" || search.status === "COMPLETED";
    return true;
  });
  const labels = items.map((item) => (item.key === "company" ? "Client: " + item.label : item.label));
  if (search.rules?.length) {
    const names = FILING_CHIPS.filter((chip) => search.rules?.includes(chip.code)).map((chip) => chip.label);
    labels.push("Filing type: " + names.join(", "));
  }
  const firstRun =
    search.view === "workload"
      ? { title: "No open deadlines", hint: "Nothing is waiting on an owner." }
      : { title: "No deadlines yet", hint: "Deadlines appear here once a client has a service with deadline rules." };
  return describeEmpty({ noun: "deadlines", filters: labels, firstRun });
}
