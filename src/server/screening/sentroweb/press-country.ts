import type { ElementHandle } from "puppeteer-core";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";

// Presses the one option of the open country list whose whole text is this country.
export async function pressCountry({ page }: SentrowebTab, country: string): Promise<void> {
  const found = await page.evaluateHandle(
    (form, wanted) => {
      const same = [...document.querySelectorAll(form.countryItem)].filter((item) => (item.querySelector(form.countryItemText)?.textContent ?? "").replace(/\s+/g, " ").trim() === wanted);
      return same.length === 1 ? same[0]! : null;
    },
    FORM,
    country,
  );
  const element = found.asElement() as ElementHandle<Element> | null;
  if (!element) throw new SentrowebError("LAYOUT_CHANGED");
  await element.click();
}
