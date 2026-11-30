import { isIP } from "node:net";
import { ValidationError } from "@/lib/errors";
import { assertScoreHost } from "@/lib/score/assert-score-host";

// The same host rule as a send, for an address written as an IP (no DNS at save time): a LAN address passes only when its
// https origin is listed in SCORE_TRIGGER_ORIGINS. A name is checked when it is called.
export async function assertTriggerAddressAllowed(url: string): Promise<void> {
  if (isIP(new URL(url).hostname.replace(/^\[(.*)\]$/, "$1")) === 0) return;
  try {
    await assertScoreHost(new URL(url));
  } catch (err) {
    throw new ValidationError("Check the trigger address.", {
      triggerUrl: [err instanceof Error ? err.message : "This address is not allowed for Score."],
    });
  }
}
