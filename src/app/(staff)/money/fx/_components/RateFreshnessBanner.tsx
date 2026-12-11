import { formatDate, formatDateTime } from "@/lib/time/format";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import type { RateFreshness } from "@/server/fx/load-rate-freshness";
import { rateStaleness } from "@/server/fx/rate-staleness";
import { SYNC_UNAVAILABLE_REASON } from "./SyncButtons";

export interface RateFreshnessBannerProps {
  freshness: RateFreshness;
  todayDayKey: string;
}

// Says how current the MAS rates are and when they were last imported. Amber when the newest one is more than 45 days old (a month was missed),
// green otherwise. Rates are not fetched on a schedule, so the amber text says what to do: add a manual rate for the date needed.
// With no MAS rates at all it also says why they are missing (they cannot be fetched yet).
export function RateFreshnessBanner({ freshness, todayDayKey }: RateFreshnessBannerProps) {
  const { daysOld, stale } = rateStaleness(freshness.latestMasDayKey, todayDayKey);
  const imported = freshness.lastImportedAt ? "Last imported " + formatDateTime(new Date(freshness.lastImportedAt)) + "." : "No MAS rates have been imported yet.";
  if (!freshness.latestMasDayKey) {
    return (
      <div className="li boxed billing-banner" role="status">
        <span className="a">
          <b>There are no MAS rates</b>
          <span>{freshness.lastImportedAt ? imported + " " : ""}{SYNC_UNAVAILABLE_REASON}</span>
        </span>
      </div>
    );
  }
  const newest = formatDate(dayKeyToDbDate(freshness.latestMasDayKey));
  const age = daysOld === 0 ? "dated today" : daysOld + (daysOld === 1 ? " day" : " days") + " old";
  return (
    <div className={stale ? "li boxed billing-banner" : "li boxed billing-banner-ok"} role="status">
      <span className="a">
        <b>{stale ? "The MAS rates are out of date" : "The MAS rates are up to date"}</b>
        <span>
          The newest MAS rate is dated {newest} ({age}). {imported}
          {stale ? " Add a manual rate for any date you need." : ""}
        </span>
      </span>
    </div>
  );
}
