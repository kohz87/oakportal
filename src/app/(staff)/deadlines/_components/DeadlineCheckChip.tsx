import Link from "next/link";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

// "Date to check": lists every open deadline whose date needs checking, whether it is late or not. A deadline that is late and
// needs a check shows as Overdue under the Overdue tile, so this is how staff find all of them in one place.
export function DeadlineCheckChip({ search }: { search: DeadlineSearch }) {
  const on = search.check === true;
  return (
    <div className="chips" role="group" aria-label="Date check">
      <Link
        href={deadlineHref(search, { check: on ? undefined : true, pending: undefined, page: 1, deadline: undefined })}
        scroll={false}
        className={on ? "chip on" : "chip"}
        aria-current={on ? "true" : undefined}
      >
        Date to check
      </Link>
    </div>
  );
}
