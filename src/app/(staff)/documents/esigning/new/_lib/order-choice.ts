
import type { EnvelopeViewData } from "./envelope-view-data";
import type { SigningOrderChoice } from "./wizard-types";

// The wizard's word for the signing order the service stored.
export function orderChoice(order: EnvelopeViewData["signingOrder"]): SigningOrderChoice {
  if (order === "SEQUENTIAL") return "Sequential";
  if (order === "PARALLEL") return "Parallel";
  return "Groups";
}
