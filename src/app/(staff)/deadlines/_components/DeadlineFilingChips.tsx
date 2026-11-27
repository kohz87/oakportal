import Link from "next/link";
import { deadlineHref } from "../_lib/deadline-href";
import { FILING_CHIPS } from "../_lib/filing-chips";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

// The ECI, Form C, AGM and AR chips: each toggles that filing type in the address bar, and several can be on together.
export function DeadlineFilingChips({ search }: { search: DeadlineSearch }) {
  const picked = search.rules ?? [];
  return (
    <div className="chips" role="group" aria-label="Filing type">
      {FILING_CHIPS.map((chip) => {
        const on = picked.includes(chip.code);
        const next = on ? picked.filter((code) => code !== chip.code) : [...picked, chip.code];
        return (
          <Link
            key={chip.code}
            href={deadlineHref(search, { rules: next, page: 1, deadline: undefined })}
            scroll={false}
            className={on ? "chip on" : "chip"}
            aria-pressed={on}
          >
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}
