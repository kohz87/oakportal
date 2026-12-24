import { channelLabel } from "@/lib/labels/channel-label";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { formatDate } from "@/lib/time/format-date";
import { formatDateTime } from "@/lib/time/format-date-time";
import { realDay } from "@/lib/time/real-day";
import { keyWords } from "./key-words";
import type { KeyForm } from "./proposal-keys";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

// One plain value as a person reads it. Text stays exactly as it was written; only fixed words of the app, days and moments are reworded,
// and a value that does not fit its form is shown as it is. "unknown" is a key the app has no form for.
export function valueText(value: string | number | boolean, form: Exclude<KeyForm, object> | "unknown"): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (form === "word") {
    const channel = channelLabel(value);
    if (channel !== value) return channel;
    return /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/.test(value) ? humanizeEnum(value) : /^[a-z][A-Za-z]*$/.test(value) ? keyWords(value) : value;
  }
  const day = form === "day" || (form === "unknown" && DAY.test(value));
  if (day && /^\d{4}-\d{2}-\d{2}(T|$)/.test(value)) {
    const date = realDay(value.slice(0, 10));
    return date ? formatDate(date) : value;
  }
  if ((form === "time" || form === "unknown") && MOMENT.test(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) || !realDay(value.slice(0, 10)) ? value : formatDateTime(date);
  }
  return value;
}
