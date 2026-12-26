import { daysBetween } from "@/lib/deadlines/days-between";
import { countNoun } from "@/lib/labels/count-noun";
import { formatDate } from "@/lib/time/format-date";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";

export type ScopeAge = { version: number; at: Date; agreedVersion: number; agreedAt: Date | null; takenAt: Date };

// How far the wording in Setup is from the one an agreement was made with: both versions, their dates and the days between. The date the service was put on the agreement stands
// in for that of a version nobody kept.
export function scopeAgeText({ version, at, agreedVersion, agreedAt, takenAt }: ScopeAge): string {
  const from = agreedAt ?? takenAt;
  const days = daysBetween(singaporeDayKey(from), singaporeDayKey(at));
  const apart = days === 0 ? "the same day" : countNoun(Math.abs(days), "day") + (days > 0 ? " later" : " earlier");
  return "The agreement has version " + agreedVersion + ", " + (agreedAt ? "published " : "put on it ") + formatDate(from) + ". Setup has version " + version + ", published " + formatDate(at) + ": " + apart + ".";
}
