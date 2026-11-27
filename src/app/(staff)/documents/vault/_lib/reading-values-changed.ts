import { normalMoneyText } from "./normal-money-text";
import type { ReadingFormValues } from "./reading-form-values";

// True when what was typed differs from what the form loaded with (amounts compared as cents).
export function readingValuesChanged(typed: ReadingFormValues, loaded: ReadingFormValues): boolean {
  return (
    typed.vendorName !== loaded.vendorName ||
    typed.documentNumber !== loaded.documentNumber ||
    typed.documentDate !== loaded.documentDate ||
    normalMoneyText(typed.total) !== normalMoneyText(loaded.total)
  );
}
