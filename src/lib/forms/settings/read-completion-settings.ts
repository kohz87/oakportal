// The completion page settings (Oakcloud parseFormCompletionSettings). Texts are trimmed, blank reads as null and a text
// longer than its limit is cut. reviewStep is on only when stored true; showPdfActions is on unless stored false.
import type { CompletionSettings } from "@/lib/forms/settings/form-settings";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readText } from "@/lib/forms/read-json/read-text";

export function readCompletionSettings(s: unknown): CompletionSettings {
  const completion = asJsonRecord(asJsonRecord(s).completion);
  return {
    reviewStep: completion.reviewStep === true,
    reviewTitle: readText(completion.reviewTitle, 120),
    reviewIntro: readText(completion.reviewIntro, 1000),
    submitLabel: readText(completion.submitLabel, 60),
    successTitle: readText(completion.successTitle, 120),
    successMessage: readText(completion.successMessage, 1000),
    showPdfActions: completion.showPdfActions !== false,
  };
}
