import { summariseFieldErrors } from "@/lib/validation/summarise-field-errors";
import type { ActionFailure } from "../../../_shared/action-result";
import { mergeFieldErrors } from "../../../_shared/merge-field-errors";

// Names the agreement's field messages as the form names its inputs. Each service row starts on the agreement date, so
// a wrong date also fails every row (items.0.startDate): that belongs to the agreement date field, and any other
// row message belongs to the services list. The summary is counted again from what is left.
export function agreementFieldErrors(failure: ActionFailure): ActionFailure {
  if (Object.keys(failure.fieldErrors).length === 0) return failure;
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(failure.fieldErrors)) {
    const row = /^items\.\d+\.(.+)$/.exec(key);
    mergeFieldErrors(fieldErrors, { [row ? (row[1] === "startDate" ? "agreementDate" : "items") : key]: messages });
  }
  return { ...failure, error: summariseFieldErrors(fieldErrors), fieldErrors };
}
