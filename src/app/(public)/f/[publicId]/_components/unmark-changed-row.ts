import { clearRowMark } from "./clear-row-mark";
import type { PubForm, PubMessage, PubRow } from "./pub-row-types";

// The person changed something in a question: take its mark off (one the page made, or one the server drew on its last answer), and say
// how many questions are still marked.
export function unmarkChangedRow(form: PubForm, target: { closest(selector: string): unknown } | null): number {
  const row = target?.closest("[data-pub-row]") as PubRow | null | undefined;
  if (row) {
    const line = row.querySelector("[data-pub-message]") as PubMessage | null;
    if (row.getAttribute("data-pub-marked") === "1" || (line !== null && !line.hidden)) clearRowMark(row);
  }
  // A marked question a rule has since hidden is not counted.
  return Array.from(form.querySelectorAll('[data-pub-marked="1"]')).filter((marked) => !marked.closest("[hidden]")).length;
}
