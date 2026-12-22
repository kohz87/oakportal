import { NAME_CHECK_NAME_MIN_LENGTH } from "@/lib/forms/name-check/name-check-types";
import { minSelectedMessage } from "@/server/forms/choices/min-selected-message";
import { nameCheckSeenInputName } from "@/server/forms/name-check/name-check-seen-input-name";
import { normalizeCompanyName } from "@/server/forms/name-check/normalize-company-name";
import type { PubControl, PubRow } from "./pub-row-types";
import { PUB_CONTROLS } from "./pub-row-types";

export const REQUIRED_TEXT = "This question is required.";
export const CHECK_NAME_TEXT = "Check this name before you go on.";

// What is wrong with one question of the page, in the server's own words, or null when it is fine (or when the browser would let it
// through today). A question that a rule has hidden, a read-only one and one the draft already holds (a stored ID number, a stored
// file) are never wrong here; the server still has the last word. It covers what the browser's own check skips: choice lists, signatures,
// and questions a rule can switch (they are never browser-required). For the rest the browser's own validity decides, so this is never
// stricter than the browser was.
export function readRowProblem(row: PubRow): string | null {
  if (row.closest("[hidden]") || row.closest("fieldset[disabled]")) return null;
  const need = row.getAttribute("data-pub-need") === "1";
  const kept = row.getAttribute("data-pub-kept") === "1";
  const type = row.getAttribute("data-pub-type");
  const key = row.getAttribute("data-pub-row") ?? "";
  const controls = Array.from(row.querySelectorAll(PUB_CONTROLS)).filter((control) => !control.disabled);
  if (type === "SINGLE_CHOICE" || type === "MULTIPLE_CHOICE") {
    // The question's own boxes, also the switched-off ones (an always-ticked choice is ticked and switched off), but not the nested ones
    // and not a choice a rule has hidden. With no choice on offer there is nothing to answer, as on the server.
    const boxes = Array.from(row.querySelectorAll(PUB_CONTROLS)).filter((control) => (control.type === "radio" || control.type === "checkbox") && control.name === "answer:" + key && !control.closest?.("[hidden]"));
    if (boxes.length === 0) return null;
    const picked = boxes.filter((control) => control.checked).length;
    if (picked === 0 && need) return REQUIRED_TEXT;
    const minimum = Number(row.getAttribute("data-pub-min") ?? "0");
    if (picked > 0 && minimum > picked) return minSelectedMessage(row.getAttribute("data-pub-label"), minimum);
  } else if (type === "SIGNATURE") {
    const held = controls.some((control) => control.type === "hidden" && (control.name === "signature-image:" + key || control.name === "answer:" + key) && control.value.trim() !== "");
    const typed = controls.some((control) => control.type === "text" && control.name === "answer:" + key && control.value.trim() !== "");
    if (need && !held && !typed) return REQUIRED_TEXT;
  } else if (type === "FILE_UPLOAD") {
    if (need && !kept && !controls.some((control) => control.type === "file" && (control.files?.length ?? 0) > 0)) return REQUIRED_TEXT;
  } else if (need && !kept) {
    const named = controls.find((control) => control.name === "answer:" + key);
    // A dropdown fed by a section's entries, with no entry yet, has only the empty choice and cannot be answered yet. Any other
    // dropdown is asked as usual, a long searched list too (its hidden select still holds every choice).
    const nothingToPick = row.getAttribute("data-pub-feeds") === "1" && named?.options !== undefined && named.options.length <= 1;
    if (named && !nothingToPick && named.value.trim() === "") return REQUIRED_TEXT;
  }
  // The mark is there only on a company name question that must be checked and can be (the page has loaded and has a check button).
  const mark = type === "COMPANY_NAME_CHECK" ? controls.find((control) => control.name === nameCheckSeenInputName(key)) : undefined;
  if (mark) {
    const name = normalizeCompanyName(controls.find((control) => control.name === "answer:" + key)?.value ?? "");
    if (name.length >= NAME_CHECK_NAME_MIN_LENGTH && name !== mark.value) return CHECK_NAME_TEXT;
  }
  const wrong: PubControl | undefined = controls.find((control) => control.willValidate !== false && control.validity !== undefined && !control.validity.valid && !(kept && control.validity.valueMissing));
  if (!wrong) return null;
  return wrong.validity?.valueMissing ? REQUIRED_TEXT : wrong.validationMessage?.trim() || "Check this answer.";
}
