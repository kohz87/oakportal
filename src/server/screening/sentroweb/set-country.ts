import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { assertNothingSent } from "./assert-nothing-sent";
import { isSearchOn } from "./is-search-on";
import { pressCountry } from "./press-country";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { verifyDetails } from "./verify-details";

const SETTLE_MS = 400;

// Chooses the country in the list and reads it back. Nothing in here can start the search: SEARCH is still off, as there is no name yet.
export async function setCountry(tab: SentrowebTab, country: string | null): Promise<void> {
  const { page, traffic } = tab;
  if (country !== null) {
    if (await isSearchOn(tab)) throw new SentrowebError("LAYOUT_CHANGED");
    await page.click(FORM.country);
    await sleepMs(SETTLE_MS);
    await page.keyboard.type(country);
    await sleepMs(SETTLE_MS);
    // Typing "Guinea" also leaves "Equatorial Guinea" in the list, so the option is taken by its whole text, never as the first one.
    const first = await page.evaluate((form) => {
      const textOf = (item: HTMLElement) => (item.querySelector(form.countryItemText)?.textContent ?? "").replace(/\s+/g, " ").trim();
      return [...document.querySelectorAll<HTMLElement>(form.countryItem)].filter((item) => item.offsetParent !== null).map(textOf).find(Boolean) ?? "";
    }, FORM);
    // Enter takes the first option of the list, as a person would do it. Any other is pressed itself.
    if (first === country && !(await isSearchOn(tab))) await page.keyboard.press("Enter");
    else await pressCountry(tab, country);
    await sleepMs(SETTLE_MS);
  }
  await verifyDetails(tab, { country, dateOfBirth: null });
  assertNothingSent(traffic);
}
