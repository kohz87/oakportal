import { PATTERNS } from "./selectors";
import type { SentrowebTab } from "./session-types";
import { waitFor } from "./wait-for";

const SETTLE_MS = 900;

// The credits in the head of the page. It says "Balance: 0" until the page's first call is answered, so a number counts only after that, and once it has stayed the same for a moment.
export async function readBalance({ page, traffic, timeouts }: SentrowebTab, signal?: AbortSignal): Promise<number> {
  let last: number | null = null;
  let since = 0;
  const { balance } = await waitFor(
    async () => {
      if (!traffic.isReady) return null;
      const shown = PATTERNS.balance.exec(await page.evaluate(() => document.body?.innerText ?? ""));
      const now = shown ? Number(shown[1]!.replace(/,/g, "")) : null;
      if (now === null || now !== last) {
        last = now;
        since = Date.now();
        return null;
      }
      return Date.now() - since >= SETTLE_MS ? { balance: now } : null;
    },
    { ms: timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" },
  );
  return balance;
}
