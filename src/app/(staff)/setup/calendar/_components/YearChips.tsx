import Link from "next/link";
import { calendarHref } from "../_lib/calendar-href";

export interface YearChipsProps {
  calendarId: string;
  years: readonly number[];
  selected: number | undefined;
}

// Holiday years as links, so one year shows at a time.
export function YearChips({ calendarId, years, selected }: YearChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Holiday year">
      {years.map((year) => (
        <Link
          key={year}
          href={calendarHref(calendarId, year)}
          className={year === selected ? "chip on" : "chip"}
          aria-current={year === selected ? "page" : undefined}
        >
          {year}
        </Link>
      ))}
    </div>
  );
}
