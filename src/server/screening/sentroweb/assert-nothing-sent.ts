import { SentrowebError } from "./sentroweb-error";
import type { Traffic } from "./session-types";

// Only our own press on SEARCH may make the page ask for the cost or search. If it did before, the page is not what this check knows.
export function assertNothingSent({ askedCost, sentSearch }: Traffic): void {
  if (askedCost || sentSearch) throw new SentrowebError("LAYOUT_CHANGED");
}
