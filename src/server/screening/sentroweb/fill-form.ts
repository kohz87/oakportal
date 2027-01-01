import { assertNothingSent } from "./assert-nothing-sent";
import { isSearchOn } from "./is-search-on";
import { runStep } from "./run-step";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { setBoxes } from "./set-boxes";
import { setCountry } from "./set-country";
import { setDateOfBirth } from "./set-date-of-birth";
import type { SentrowebSearch } from "./types";
import { verifyBoxes } from "./verify-boxes";
import { verifyDetails } from "./verify-details";
import { verifyName } from "./verify-name";
import { waitFor } from "./wait-for";
import { wantedBoxes } from "./wanted-boxes";

// Fills in the form, up to SEARCH. The name comes last, because SEARCH stays off until there is one: nothing can start the search while the rest is filled in.
export async function fillForm(tab: SentrowebTab, search: SentrowebSearch, signal?: AbortSignal): Promise<void> {
  const boxes = wantedBoxes(search);
  await runStep(tab, "country", () => setCountry(tab, search.country));
  await runStep(tab, "boxes", () => setBoxes(tab, boxes, signal));
  await runStep(tab, "date-of-birth", () => setDateOfBirth(tab, search, signal));
  await runStep(tab, "name", async () => {
    await tab.page.type(FORM.name, search.name);
    await verifyName(tab, search.name);
  });
  // The page can change a field while SEARCH is still off, so everything is read once more when it is on, right before the press.
  await runStep(tab, "read-back", async () => {
    await waitFor(() => isSearchOn(tab), { ms: tab.timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" });
    await verifyName(tab, search.name);
    await verifyDetails(tab, search);
    await verifyBoxes(tab, boxes);
    if (!(await isSearchOn(tab))) throw new SentrowebError("LAYOUT_CHANGED");
    assertNothingSent(tab.traffic);
  });
}
