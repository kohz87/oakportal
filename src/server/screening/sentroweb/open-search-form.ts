import { logger } from "@/lib/log/logger";
import { goTo } from "./go-to";
import { isAt } from "./is-at";
import { FORM, PATHS } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { signIn } from "./sign-in";
import { throwIfStopped } from "./throw-if-stopped";
import { waitFor } from "./wait-for";

const QUIET_MS = 800;
const LONGEST_QUIET_MS = 10_000;

// Opens an empty search form that is ready for use. If Sentroweb signed the check out in the meantime, it signs in once more, and only here, where nothing is sent yet.
export async function openSearchForm(tab: SentrowebTab, signal?: AbortSignal): Promise<void> {
  const { page, traffic, timeouts } = tab;
  const wait = { ms: timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" } as const;
  const open = async () => {
    traffic.isReady = false;
    await goTo(tab, PATHS.search, signal);
    await waitFor(async () => isAt(tab, PATHS.signIn) || (await page.$(FORM.name)) !== null, wait);
    if (isAt(tab, PATHS.signIn)) return false;
    // The form is drawn before it works: a press on a box is ignored until the page's first call is answered.
    await waitFor(() => traffic.isReady, wait);
    // A page that never goes quiet is still read back before the search.
    await page.waitForNetworkIdle({ idleTime: QUIET_MS, timeout: Math.min(timeouts.stepMs, LONGEST_QUIET_MS) }).catch(() => undefined);
    throwIfStopped(signal);
    return true;
  };
  if (await open()) return;
  if (tab.signedInAgain) throw new SentrowebError("SESSION_EXPIRED");
  tab.signedInAgain = true;
  logger.warn("Sentroweb: signed out between two searches, signing in once more");
  await signIn(tab, signal);
  if (!(await open())) throw new SentrowebError("SESSION_EXPIRED");
}
