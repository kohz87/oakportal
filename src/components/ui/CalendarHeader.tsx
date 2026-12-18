import { MONTH_LABELS } from "./calendar-constants";
import { calendarMonthAllowed } from "./calendar-month-allowed";
import { calendarYears } from "./calendar-years";
import { Icon } from "./Icon";

export function CalendarHeader({
  year,
  month,
  min,
  max,
  onShow,
}: {
  year: number;
  month: number;
  min?: string;
  max?: string;
  onShow: (year: number, month: number) => void;
}) {
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return (
    <div className="cal-head">
      <button
        type="button"
        className="cal-step cal-prev"
        aria-label="Previous month"
        disabled={!calendarMonthAllowed(year, month - 1, min, max)}
        onClick={() => onShow(previousYear, previousMonth)}
      >
        <Icon name="chevron" size={16} />
      </button>
      <select
        className="input cal-month"
        aria-label="Month"
        value={month}
        onChange={(event) => onShow(year, Number(event.target.value))}
      >
        {MONTH_LABELS.map((label, index) => (
          <option key={label} value={index + 1} disabled={!calendarMonthAllowed(year, index + 1, min, max)}>
            {label}
          </option>
        ))}
      </select>
      <select
        className="input cal-year"
        aria-label="Year"
        value={year}
        onChange={(event) => onShow(Number(event.target.value), month)}
      >
        {calendarYears(year, min, max).map((listed) => (
          <option key={listed} value={listed}>
            {listed}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="cal-step cal-next"
        aria-label="Next month"
        disabled={!calendarMonthAllowed(year, month + 1, min, max)}
        onClick={() => onShow(nextYear, nextMonth)}
      >
        <Icon name="chevron" size={16} />
      </button>
    </div>
  );
}
