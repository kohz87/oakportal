/** True when a dialog or drawer (not the Ask Score window itself) is open, so Ctrl J must not open a window under it. */
export function askScoreBlockedByDialog(doc: Pick<Document, "querySelector">): boolean {
  return doc.querySelector('[aria-modal="true"]:not(.spanel)') !== null;
}
