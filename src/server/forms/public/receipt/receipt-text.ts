import { endSentence } from "@/lib/labels/end-sentence";
import type { CompletionSettings } from "@/lib/forms/settings/form-settings";

// The words on the confirmation page: the form's own title and message (settings.completion) or the plain defaults. {reference} in the message
// becomes the response reference; with no valid receipt it is taken out, so no placeholder ever shows. Plain text only.
export function receiptText(
  completion: Pick<CompletionSettings, "successTitle" | "successMessage">,
  input: { formTitle: string; reference: string | null },
): { heading: string; message: string } {
  const heading = completion.successTitle ?? "Thank you";
  if (completion.successMessage === null) {
    return { heading, message: endSentence("We have received your answers for " + input.formTitle) };
  }
  const message = completion.successMessage.replace(/\{reference\}/g, input.reference ?? "").replace(/\s{2,}/g, " ").trim();
  return { heading, message };
}
