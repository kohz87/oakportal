import type { ElementHandle } from "puppeteer-core";
import { DIALOG } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";

// Presses a button of the box that asks to confirm the cost.
export async function pressInDialog({ page }: SentrowebTab, button: "cancel" | "confirm"): Promise<void> {
  const found = await page.evaluateHandle((root, selector) => document.querySelector(root)?.querySelector(selector) ?? null, DIALOG.root, DIALOG[button]);
  const element = found.asElement() as ElementHandle<Element> | null;
  if (!element) throw new SentrowebError("LAYOUT_CHANGED");
  await element.click();
}
