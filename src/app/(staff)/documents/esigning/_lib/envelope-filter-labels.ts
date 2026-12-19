import type { EnvelopeTabKey } from "@/server/esigning/envelope-tabs";
import { ENVELOPE_TAB_LABELS } from "./envelope-tab-labels";

// What narrows the envelope list besides the main search, in plain words, for an empty list to name: the tab ("All" is no
// filter) and the Company search.
export function envelopeFilterLabels({ tab, company }: { tab: EnvelopeTabKey; company: string }): string[] {
  return [...(tab === "all" ? [] : ["Tab: " + ENVELOPE_TAB_LABELS[tab]]), ...(company ? ["Company: " + company] : [])];
}
