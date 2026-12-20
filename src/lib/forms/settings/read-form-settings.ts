// The whole settings object of a form, read section by section with each section's own defaults. Any input (null, text,
// a number, a list, a record of junk) gives a full object of defaults; the input is never changed. The result is a new
// object every time.
import type { FormSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readAccessSettings } from "@/lib/forms/settings/read-access-settings";
import { readAiParsingSettings } from "@/lib/forms/settings/read-ai-parsing-settings";
import { readAppearanceSettings } from "@/lib/forms/settings/read-appearance-settings";
import { readCompletionSettings } from "@/lib/forms/settings/read-completion-settings";
import { readDraftSettings } from "@/lib/forms/settings/read-draft-settings";
import { readFileNamingSettings } from "@/lib/forms/settings/read-file-naming-settings";
import { readI18nSettings } from "@/lib/forms/settings/read-i18n-settings";
import { readNotificationSettings } from "@/lib/forms/settings/read-notification-settings";
import { readResponseTableSettings } from "@/lib/forms/settings/read-response-table-settings";
import { readSaveAndContinue } from "@/lib/forms/settings/read-save-and-continue";
import { readTemplateBinding } from "@/lib/forms/settings/read-template-binding";

export function readFormSettings(raw: unknown): FormSettings {
  const s = asJsonRecord(raw);
  const access = readAccessSettings(s);
  return {
    acceptingResponses: access.acceptingResponses,
    closesAt: access.closesAt,
    saveAndContinue: readSaveAndContinue(s),
    completion: readCompletionSettings(s),
    notifications: readNotificationSettings(s),
    drafts: readDraftSettings(s),
    hideLogo: s.hideLogo === true,
    hideFooter: s.hideFooter === true,
    fileNaming: readFileNamingSettings(s),
    responseTable: readResponseTableSettings(s),
    i18n: readI18nSettings(s),
    appearance: readAppearanceSettings(s),
    template: readTemplateBinding(s),
    aiParsing: readAiParsingSettings(s),
  };
}
