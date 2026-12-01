// The first control that has something wrong with it: one marked invalid, or one inside a field that shows a message.
// Hidden inputs and disabled controls are skipped.
export const FIRST_INVALID_SELECTOR = [
  '[aria-invalid="true"]:not([type="hidden"]):not(:disabled)',
  '.field:has([role="alert"]) :is(input:not([type="hidden"]), select, textarea):not(:disabled)',
].join(", ");

// The summary at the top of the form (see FormSummary). It is where focus goes when no field has a message of its own,
// such as a refusal or "sent for approval", so a failed save is never silent.
export const FORM_SUMMARY_SELECTOR = "[data-form-summary]";

// Moves focus to the first control in the form that has an error, else to the summary at the top. Focusing scrolls it
// into view. Returns false when there is nothing to focus.
export function focusFirstInvalid(form: Pick<HTMLFormElement, "querySelector"> | null): boolean {
  const target = form?.querySelector<HTMLElement>(FIRST_INVALID_SELECTOR) ?? form?.querySelector<HTMLElement>(FORM_SUMMARY_SELECTOR);
  if (!target) return false;
  target.focus();
  return true;
}
