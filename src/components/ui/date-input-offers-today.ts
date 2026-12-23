import { clampDay } from "./clamp-day";
import { readDateInput } from "./date-input-read";

export interface OffersTodayInput {
  /** The text in the box. */
  text: string;
  /** Singapore today as a day key. */
  today: string;
  min?: string;
  max?: string;
  /** The box can be changed (not read-only, not disabled). */
  editable: boolean;
  /** False where a past or future day is asked for by nature (a date of birth). */
  shortcut: boolean;
}

// Whether the date box shows its Today button: the box is empty or holds another day, and the calendar's own Today would be allowed.
// Half-typed text hides it, so the person typing has the whole box.
export function dateInputOffersToday({ text, today, min, max, editable, shortcut }: OffersTodayInput): boolean {
  if (!editable || !shortcut || clampDay(today, min, max) !== today) return false;
  if (text.trim() === "") return true;
  const day = readDateInput(text);
  return day !== null && day !== today;
}
