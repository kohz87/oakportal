import { firstUsableControl } from "./first-usable-control";
import type { PubMessage, PubRow } from "./pub-row-types";

// Takes the mark and the message off one question (the person changed it, or the page is about to check again).
export function clearRowMark(row: PubRow): void {
  const line = row.querySelector("[data-pub-message]") as PubMessage | null;
  if (line) {
    line.textContent = "";
    line.hidden = true;
  }
  if (row.getAttribute("role")) row.removeAttribute("aria-invalid");
  firstUsableControl(row)?.removeAttribute("aria-invalid");
  row.removeAttribute("data-pub-marked");
}
