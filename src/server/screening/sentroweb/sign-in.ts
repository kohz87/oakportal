import { logger } from "@/lib/log/logger";
import { asksExtraStep } from "./asks-extra-step";
import { goTo } from "./go-to";
import { isAt } from "./is-at";
import { readBalance } from "./read-balance";
import { FORM, PATHS, SIGN_IN } from "./selectors";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

// Signs in once and gives the balance. A sign-in that Sentroweb refuses is never tried again, for that could lock the account.
export async function signIn(tab: SentrowebTab, signal?: AbortSignal): Promise<number> {
  const { page, traffic, settings } = tab;
  const wait = { ms: tab.timeouts.stepMs, signal };
  await goTo(tab, PATHS.signIn, signal);
  await waitFor(() => page.$(SIGN_IN.accountId), { ...wait, otherwise: "LAYOUT_CHANGED" });
  for (const selector of [SIGN_IN.username, SIGN_IN.password, SIGN_IN.submit]) if (!(await page.$(selector))) throw new SentrowebError("LAYOUT_CHANGED");
  traffic.signInStatus = null;
  traffic.isReady = false;
  await page.type(SIGN_IN.accountId, settings.accountId);
  await page.type(SIGN_IN.username, settings.username);
  await page.type(SIGN_IN.password, settings.password);
  await page.click(SIGN_IN.submit);
  try {
    await waitFor(
      async () => {
        if (isAt(tab, PATHS.main)) return true;
        if (traffic.signInStatus === null) return null;
        if (traffic.signInStatus >= 400) throw new SentrowebError("LOGIN_FAILED");
        if (!isAt(tab, PATHS.signIn)) throw new SentrowebError("LAYOUT_CHANGED");
        if (await asksExtraStep(tab)) throw new SentrowebError("MFA_OR_CAPTCHA_REQUIRED");
        return null;
      },
      { ...wait, otherwise: "TIMEOUT" },
    );
    await waitFor(() => page.$(FORM.name), { ...wait, otherwise: "LAYOUT_CHANGED" });
  } catch (error) {
    // It answered, but the search page never came: the page itself says whether it wants a person.
    const isUnclear = error instanceof SentrowebError && !signal?.aborted && (error.code === "LAYOUT_CHANGED" || (error.code === "TIMEOUT" && traffic.signInStatus !== null));
    if (!isUnclear) throw error;
    throw new SentrowebError((await asksExtraStep(tab)) ? "MFA_OR_CAPTCHA_REQUIRED" : "LAYOUT_CHANGED");
  }
  const balance = await readBalance(tab, signal);
  logger.info("Sentroweb: signed in");
  return balance;
}
