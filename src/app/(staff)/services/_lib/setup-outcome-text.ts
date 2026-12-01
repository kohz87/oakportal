import { countPhrase } from "./count-phrase";

export type SetupOutcome = { created: number; linked: number; rulesAttached: number; redated: number; cancelled: number };

// The toast after setting up a service's deadlines: what was done, or that nothing needed doing.
export function setupOutcomeText(outcome: SetupOutcome): string {
  const parts: string[] = [];
  if (outcome.created > 0) parts.push(countPhrase(outcome.created, "deadline") + " added");
  if (outcome.linked > 0) parts.push(countPhrase(outcome.linked, "existing deadline") + " linked");
  if (outcome.redated > 0) parts.push(countPhrase(outcome.redated, "deadline") + " moved");
  if (outcome.cancelled > 0) parts.push(countPhrase(outcome.cancelled, "deadline") + " cancelled");
  if (parts.length === 0 && outcome.rulesAttached > 0) return "Deadline rules added; no deadlines are due yet";
  return parts.length === 0 ? "Nothing to set up: the deadlines were already in place" : "Deadlines set up: " + parts.join(", ");
}
