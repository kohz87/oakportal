export type StartHereState = "offer" | "working" | "draft" | "manual";

export interface StartHereFacts {
  connected: boolean;
  isPerson: boolean;
  chosenManual: boolean;
  // The trigger for this item's kind is on and the person may hand it over.
  canOffer: boolean;
  hasDraft: boolean;
  hasOpenJob: boolean;
}

// Which Start here box shows. The person's own choice, no connection or an agent always give the plain steps; then a
// waiting draft, then a job in progress, then the offer; with nothing to offer the plain steps show.
export function chooseStartHereState(facts: StartHereFacts): StartHereState {
  if (!facts.connected || !facts.isPerson || facts.chosenManual) return "manual";
  if (facts.hasDraft) return "draft";
  if (facts.hasOpenJob) return "working";
  return facts.canOffer ? "offer" : "manual";
}
