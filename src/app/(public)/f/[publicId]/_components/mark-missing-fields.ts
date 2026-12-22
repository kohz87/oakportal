import { ID_NUMBER_MESSAGE } from "@/server/forms/id-number-messages";
import { clearRowMark } from "./clear-row-mark";
import { markRow } from "./mark-row";
import type { PubControl, PubForm, PubMessage } from "./pub-row-types";
import { readRowProblem, REQUIRED_TEXT } from "./read-row-problem";

const ID_REASONS: readonly string[] = Object.values(ID_NUMBER_MESSAGE);

// Checks every shown question of the page at once and marks each wrong one with its own message. Returns how many are wrong and the first
// one's control (for focus). Earlier page marks are taken off first, so a question put right is not marked again; the server's own messages stay.
export function markMissingFields(form: PubForm): { count: number; first: PubControl | null } {
  let count = 0;
  let first: PubControl | null = null;
  for (const row of Array.from(form.querySelectorAll("[data-pub-row]"))) {
    // Why an ID number was refused. The box comes back blank, so it must not turn into a plain "required".
    const line = row.querySelector("[data-pub-message]") as PubMessage | null;
    const refused = line && !line.hidden && ID_REASONS.includes(line.textContent ?? "") ? line.textContent : null;
    // Only a mark this page made comes off: a message the server gave stays until that question changes.
    if (row.getAttribute("data-pub-marked") === "1") clearRowMark(row);
    const problem = readRowProblem(row);
    if (problem === null) continue;
    count += 1;
    const control = markRow(row, problem === REQUIRED_TEXT && refused ? refused : problem);
    first = first ?? control;
  }
  return { count, first };
}
