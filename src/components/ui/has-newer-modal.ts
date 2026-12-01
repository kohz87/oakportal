const FOLLOWING = 4; // Node.DOCUMENT_POSITION_FOLLOWING

// True when another modal dialog or drawer sits after `container` in the page (portals are added in the order they open), so it is the one on top.
export function hasNewerModal(container: Element, doc: Pick<Document, "querySelectorAll"> = document): boolean {
  return Array.from(doc.querySelectorAll('[aria-modal="true"]:not(.spanel)')).some(
    (other) => other !== container && !container.contains(other) && (container.compareDocumentPosition(other) & FOLLOWING) !== 0,
  );
}
