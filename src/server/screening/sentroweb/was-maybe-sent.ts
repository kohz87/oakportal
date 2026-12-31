import { quietPage } from "./quiet-page";
import type { SentrowebTab } from "./session-types";

// After a search that failed around the press on SEARCH: may it have reached Sentroweb? It is certain that it did not only when the page never asked for the cost, or was told that it costs credits, for then it
// waits for a confirmation we never give. That no request was seen proves nothing.
export async function wasMaybeSent(tab: SentrowebTab): Promise<boolean> {
  const { traffic } = tab;
  if (traffic.sentSearch || !(await quietPage(tab)) || traffic.sentSearch) return true;
  return traffic.askedCost && !(traffic.cost?.status === 200 && traffic.cost.deducts === true);
}
