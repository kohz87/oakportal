import { firstUsableControl } from "./first-usable-control";
import type { PubMessage, PubRow } from "./pub-row-types";

// Marks one question wrong: the message goes in the question's own message line (the one the server fills when it refuses a post), the control
// is marked invalid and points at the message, and a choice list gets its red frame. Returns the control, to take focus.
export function markRow(row: PubRow, message: string) {
  const line = row.querySelector("[data-pub-message]") as PubMessage | null;
  const control = firstUsableControl(row);
  // The app's date box shows the very same reason under itself once the person has left it: one message, not two.
  const ownMessage = row.querySelector(".form-error") !== null;
  if (line && !ownMessage) {
    line.textContent = message;
    line.hidden = false;
  }
  if (row.getAttribute("role")) row.setAttribute("aria-invalid", "true");
  if (control) {
    control.setAttribute("aria-invalid", "true");
    const tokens = (control.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (line && !ownMessage && !tokens.includes(line.id)) control.setAttribute("aria-describedby", [...tokens, line.id].join(" "));
  }
  row.setAttribute("data-pub-marked", "1");
  return control;
}
