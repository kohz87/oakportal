import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { assertNothingSent } from "./assert-nothing-sent";
import { pressBox } from "./press-box";
import { readBox } from "./read-box";
import type { SentrowebTab } from "./session-types";
import { throwIfStopped } from "./throw-if-stopped";
import { verifyBoxes } from "./verify-boxes";
import { waitFor } from "./wait-for";
import type { WantedBox } from "./wanted-boxes";

const TRIES = 3;
const SETTLE_MS = 400;

// Ticks and unticks the boxes of the form and reads them back. Each is read again before every press, so a press that did work is never undone.
export async function setBoxes(tab: SentrowebTab, boxes: readonly WantedBox[], signal?: AbortSignal): Promise<void> {
  for (const { label, isOn, mayBeMissing } of boxes) {
    throwIfStopped(signal);
    // Male and Female come only after Individual is ticked.
    if (!mayBeMissing) await waitFor(async () => (await readBox(tab, label)) !== null, { ms: tab.timeouts.stepMs, signal, otherwise: "LAYOUT_CHANGED" });
    for (let tries = 0; tries < TRIES; tries++) {
      const now = await readBox(tab, label);
      if (now === null || now === isOn) break;
      await pressBox(tab, label);
      await sleepMs(SETTLE_MS);
    }
  }
  await verifyBoxes(tab, boxes);
  assertNothingSent(tab.traffic);
}
