import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "./live-state-schema";
import { readLiveField } from "./read-live-field";

// True for a field without a value that somebody has to fill in. A detail an agreement does not hold about a signer or representative (no
// phone number, say) and a question that is not needed are none: nothing prints there.
export function isBlankField(state: LiveState, attrs: FieldAttrs): boolean {
  const field = readLiveField(state, attrs);
  return !field?.value.trim() && !field?.mayBeBlank;
}
