// Applies a settings patch to the stored settings. Stored keys outside the patch stay, unknown keys inside a section
// stay, a scalar key is replaced, and a null removes a key. A section that ends up empty, or a completion section equal to
// Oakcloud's default, is removed. A drafts.enabled in the patch also writes saveAndContinue (same value), and a saveAndContinue
// in the patch also writes drafts.enabled, so the two never disagree. Recipient emails are stored lower-cased and deduped. Neither argument is changed.
import type { FormSettingsPatch } from "@/lib/forms/settings/form-settings-patch-schema";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { isDefaultCompletion } from "@/lib/forms/settings/is-default-completion";
import { mergeSettingsSection } from "@/lib/forms/settings/merge-settings-section";
import { normalizeRecipientEmails } from "@/lib/forms/settings/normalize-recipient-emails";

const SECTION_KEYS = new Set(["completion", "notifications", "drafts", "fileNaming", "responseTable", "respondent"]);

export function mergeFormSettings(stored: unknown, patch: FormSettingsPatch): Record<string, unknown> {
  const next: Record<string, unknown> = structuredClone(asJsonRecord(stored));
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (!SECTION_KEYS.has(key)) {
      if (value === null) delete next[key];
      else next[key] = value;
      continue;
    }
    const section = value as Record<string, unknown>;
    const sectionPatch =
      key === "notifications" && Array.isArray(section.completionRecipientEmails)
        ? { ...section, completionRecipientEmails: normalizeRecipientEmails(section.completionRecipientEmails) }
        : section;
    const merged = mergeSettingsSection(next[key], sectionPatch);
    const isEmpty = Object.keys(merged).length === 0;
    if (isEmpty || (key === "completion" && isDefaultCompletion(merged))) delete next[key];
    else next[key] = merged;
  }
  // The two draft keys never disagree: whichever the patch sets, the other follows (the drafts section wins when both are set).
  if (patch.drafts?.enabled !== undefined) next.saveAndContinue = patch.drafts.enabled;
  else if (typeof patch.saveAndContinue === "boolean") next.drafts = { ...asJsonRecord(next.drafts), enabled: patch.saveAndContinue };
  return next;
}
