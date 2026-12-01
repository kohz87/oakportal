import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { ENVELOPE_TAB_LABELS } from "./envelope-tab-labels";

// The tab that narrows the envelope list, in plain words, for an empty list to name. "All" is no filter.
export function envelopeFilterLabels(tab: EnvelopeTabKey): string[] {
  return tab === "all" ? [] : ["Tab: " + ENVELOPE_TAB_LABELS[tab]];
}
