// The draft settings (Oakcloud parseFormDraftSettings). enabled is on only when stored true. autoDeleteDays is a whole
// number (a numeric text is read too) clamped to 1 to 365; anything else gives the default of 14.
import { DEFAULT_DRAFT_AUTO_DELETE_DAYS, type DraftSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readInt } from "@/lib/forms/read-json/read-int";

const MIN_DAYS = 1;
const MAX_DAYS = 365;

export function readDraftSettings(s: unknown): DraftSettings {
  const drafts = asJsonRecord(asJsonRecord(s).drafts);
  return {
    enabled: drafts.enabled === true,
    autoDeleteDays:
      readInt(drafts.autoDeleteDays, { min: MIN_DAYS, max: MAX_DAYS, over: "clamp", strings: true }) ??
      DEFAULT_DRAFT_AUTO_DELETE_DAYS,
  };
}
