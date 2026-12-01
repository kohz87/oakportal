import Link from "next/link";
import { deadlineHref } from "../_lib/deadline-href";
import { FILING_CHIPS } from "../_lib/filing-chips";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

const ALL_CODES: string[] = FILING_CHIPS.map((chip) => chip.code);

// The ECI, Form C, AGM and AR chips (mockup): all four start on (filled, with a tick) and turning one off hides that filing (plain outline). No "rules" param
// means all four are on; turning all but one off keeps that one, and turning the last one off goes back to all four.
export function DeadlineFilingChips({ search }: { search: DeadlineSearch }) {
  const picked = search.rules ?? ALL_CODES;
  return (
    <div className="chips" role="group" aria-label="Filing type">
      {FILING_CHIPS.map((chip) => {
        const on = picked.includes(chip.code);
        const next = on ? picked.filter((code) => code !== chip.code) : [...picked, chip.code];
        const rules = next.length === 0 || next.length === ALL_CODES.length ? undefined : next;
        return (
          <Link
            key={chip.code}
            href={deadlineHref(search, { rules, page: 1, deadline: undefined })}
            scroll={false}
            className={on ? "chip chip-toggle on" : "chip chip-toggle"}
            aria-current={on ? "true" : undefined}
            title={on ? "Showing " + chip.label + " deadlines. Select to hide them." : "Hiding " + chip.label + " deadlines. Select to show them."}
          >
            {on ? <span aria-hidden="true">✓</span> : null}
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}
