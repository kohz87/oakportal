import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { DRAFT_TTL_DAYS } from "./draft-expiry";

// How many days a saved draft lasts. A form that does not store a number of days keeps today's 30 days (the switch for
// saving and coming back writes a drafts section with no number, and must not shorten it); a form with one follows
// Oakcloud's key (read with its clamp 1-365, junk reading as 14).
export function draftLifetimeDays(settings: unknown): number {
  const drafts = asJsonRecord(settings).drafts;
  if (drafts === null || typeof drafts !== "object" || Array.isArray(drafts)) return DRAFT_TTL_DAYS;
  const stored = (drafts as Record<string, unknown>).autoDeleteDays;
  if (stored === undefined || stored === null) return DRAFT_TTL_DAYS;
  return readFormSettings(settings).drafts.autoDeleteDays;
}
