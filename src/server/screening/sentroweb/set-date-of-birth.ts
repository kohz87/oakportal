import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { assertNothingSent } from "./assert-nothing-sent";
import { isSearchOn } from "./is-search-on";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import type { SentrowebSearch } from "./types";
import { verifyDetails } from "./verify-details";
import { waitFor } from "./wait-for";

const SETTLE_MS = 400;

// Types the date of birth into its field, which comes only after Individual is ticked, and reads it back.
export async function setDateOfBirth(tab: SentrowebTab, details: Pick<SentrowebSearch, "country" | "dateOfBirth">, signal?: AbortSignal): Promise<void> {
  if (details.dateOfBirth !== null) {
    if (await isSearchOn(tab)) throw new SentrowebError("LAYOUT_CHANGED");
    await waitFor(() => tab.page.$(FORM.dateOfBirth), { ms: tab.timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" });
    await tab.page.type(FORM.dateOfBirth, details.dateOfBirth);
    await sleepMs(SETTLE_MS);
  }
  await verifyDetails(tab, details);
  assertNothingSent(tab.traffic);
}
