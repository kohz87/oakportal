import { publicFieldId } from "./public-field-id";
import type { PubControl, PubRow } from "./pub-row-types";
import { PUB_CONTROLS } from "./pub-row-types";

// The control of a row that takes the mark and the focus. A control a person can reach (not hidden, not the screen-reader copy of a search
// box, not switched off) that carries the question's own id comes first: it is the main box (the phone number, not its country code). Failing
// that, the first reachable one.
export function firstUsableControl(row: PubRow): PubControl | null {
  const reachable = Array.from(row.querySelectorAll(PUB_CONTROLS)).filter((control) => control.type !== "hidden" && !control.disabled && control.getAttribute("aria-hidden") !== "true");
  const own = publicFieldId(row.getAttribute("data-pub-row") ?? "");
  return reachable.find((control) => (control.id ?? control.getAttribute("id")) === own) ?? reachable[0] ?? null;
}
