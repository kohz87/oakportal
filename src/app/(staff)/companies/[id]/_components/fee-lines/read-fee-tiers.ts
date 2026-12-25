import { readFeeLineTiers } from "./read-fee-line-tiers";

// The tiers of a fee form (a fee line or a default fee): the table when "Priced by quantity" is on, null when it is off, and undefined (keep what is
// stored) when the stored tiers could not be shown, which the form says in tiersUnread.
export function readFeeTiers(formData: FormData) {
  if (formData.get("tiered") === "on") return readFeeLineTiers(formData);
  return formData.get("tiersUnread") === "on" ? undefined : null;
}
