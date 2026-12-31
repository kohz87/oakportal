import type { ElementHandle } from "puppeteer-core";
import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { isAt } from "./is-at";
import { MENU, PATHS } from "./selectors";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

const MENU_MS = 300;
const SIGN_OUT_MS = 5_000;

// Signs out through the menu of the page.
export async function signOut(tab: SentrowebTab): Promise<void> {
  if (!isAt(tab, PATHS.main)) return;
  await tab.page.click(MENU.toggle);
  await sleepMs(MENU_MS);
  const item = await tab.page.evaluateHandle((menu) => [...document.querySelectorAll(menu.item)].find((one) => (one.textContent ?? "").replace(/\s+/g, " ").trim() === menu.signOutText) ?? null, MENU);
  await (item.asElement() as ElementHandle<Element> | null)?.click();
  await waitFor(() => isAt(tab, PATHS.signIn), { ms: SIGN_OUT_MS, otherwise: "TIMEOUT" });
}
