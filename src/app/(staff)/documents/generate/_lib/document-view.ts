import { sameJson } from "@/lib/live-doc/same-json";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { shownText } from "@/lib/live-doc/shown-text";
import { printedCauses } from "./printed-causes";
import { sameShown } from "./same-shown";
import type { OpenedDocument } from "./setup-types";

/** A document as it was on the screen, and the answers it was read from (OpenedCompany.stamp). */
export type DrawnDocument = { one: OpenedDocument; stamp: string };
/** new: never on the screen. seen: it was there as it is now. own: only this person's answers changed it since. moved: somebody else changed something in it since (what). */
export type DocumentView = { view: "new" | "seen" | "own" | "moved"; what: string[] };

// What the person at this page has seen of a document. drawn: as it was on their screen last; now: as it would be made.
export function documentView(drawn: DrawnDocument | undefined, now: DrawnDocument): DocumentView {
  if (!drawn) return { view: "new", what: [] };
  // Another list of resolutions, or another agreement, is this person's own doing, unless their answers are the same: then somebody else changed it. What only one of the two has says nothing then of what somebody else changed.
  const chose = drawn.stamp !== now.stamp && (!sameJson(drawn.one.resolutions, now.one.resolutions) || drawn.one.agreementId !== now.one.agreementId);
  const both = (seal: DocumentSeal, other: DocumentSeal) => (chose ? Object.fromEntries(Object.entries(seal).filter(([part]) => Object.hasOwn(other, part) && (part !== "agreement" || drawn.one.agreementId === now.one.agreementId))) : seal);
  const inside = [...sealDifferences(drawn.one.seal ?? {}, now.one.seal ?? {}), ...(sameJson(drawn.one.ids, now.one.ids) ? [] : ["an ID number"])];
  // A Word file shows no text here: the seal of all it is filled with says whether it is the same, and without one all it holds.
  const { one } = now;
  const isSame = () => (one.word ? (one.seal !== null && drawn.one.seal !== null) || shownText(drawn.one.live) === shownText(one.live) : sameShown(drawn.one.live, one.live));
  if (drawn.one === one || (inside.length === 0 && isSame())) return { view: "seen", what: [] };
  const [before, after] = [both(drawn.one.read, one.read), both(one.read, drawn.one.read)];
  const all = sealDifferences(before, after);
  if (all.length > 0) {
    // By what its text prints; what only decides a section is named when nothing else explains it.
    const printed = sealDifferences(printedCauses(drawn.one, before), printedCauses(one, after));
    return { view: "moved", what: printed.length > 0 ? printed : all };
  }
  // From the very same answers, so it is nothing this person did.
  return drawn.stamp === now.stamp ? { view: "moved", what: inside } : { view: "own", what: [] };
}
