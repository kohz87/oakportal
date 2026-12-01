import { isCodeFileName } from "./is-code-file-name";

// The title a draft gets when nothing better is known: it stands in for a real title, as a code does.
export const PLACEHOLDER_ENVELOPE_TITLE = "New envelope";

// True for an envelope title that is only a code (an ID) or the "New envelope" placeholder: screens show the first document's name instead.
export function isStandInEnvelopeTitle(title: string): boolean {
  return title.trim() === PLACEHOLDER_ENVELOPE_TITLE || isCodeFileName(title);
}
