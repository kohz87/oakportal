import { readBox } from "./read-box";
import { SentrowebError } from "./sentroweb-error";
import type { SentrowebTab } from "./session-types";
import type { WantedBox } from "./wanted-boxes";

// Every box must stand as this search needs it.
export async function verifyBoxes(tab: SentrowebTab, boxes: readonly WantedBox[]): Promise<void> {
  for (const { label, isOn, mayBeMissing } of boxes) {
    const now = await readBox(tab, label);
    if (now === null ? !mayBeMissing : now !== isOn) throw new SentrowebError("LAYOUT_CHANGED");
  }
}
