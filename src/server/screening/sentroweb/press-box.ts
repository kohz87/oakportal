import type { ElementHandle } from "puppeteer-core";
import { FORM } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";

// Presses the label of a box.
export async function pressBox({ page }: SentrowebTab, label: string): Promise<void> {
  const found = await page.evaluateHandle(
    (form, wanted) => [...document.querySelectorAll(form.box)].map((box) => box.querySelector(form.boxLabel)).find((one) => (one?.textContent ?? "").replace(/\s+/g, " ").trim() === wanted) ?? null,
    FORM,
    label,
  );
  const element = found.asElement() as ElementHandle<Element> | null;
  if (!element) throw new SentrowebError("LAYOUT_CHANGED");
  await element.click();
}
