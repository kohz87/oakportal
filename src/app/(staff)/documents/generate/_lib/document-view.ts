import { sameJson } from "@/lib/live-doc/same-json";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { sealDifferences } from "@/lib/seal/seal-differences";
import { sameShown } from "./same-shown";
import type { OpenedDocument } from "./setup-types";

/** A document as it was on the screen, and the answers it was read from (OpenedCompany.stamp). */
export type DrawnDocument = { one: OpenedDocument; stamp: string };
/** new: never on the screen. seen: it was there as it is now. own: only this person's answers changed it since. moved: somebody else changed something in it since (what). */
export type DocumentView = { view: "new" | "seen" | "own" | "moved"; what: string[] };

// What the person at this page has seen of a document. drawn: as it was on their screen last; now: as it would be made.
export function documentView(drawn: DrawnDocument | undefined, now: DrawnDocument): DocumentView {
  if (!drawn) return { view: "new", what: [] };
  // Another list of resolutions, or another agreement, is this person's own doing. What only one of the two has says nothing then of what somebody else changed.
  const chose = !sameJson(drawn.one.resolutions, now.one.resolutions) || drawn.one.agreementId !== now.one.agreementId;
  const both = (seal: DocumentSeal, other: DocumentSeal) => (chose ? Object.fromEntries(Object.entries(seal).filter(([part]) => Object.hasOwn(other, part) && (part !== "agreement" || drawn.one.agreementId === now.one.agreementId))) : seal);
  const inside = [...sealDifferences(drawn.one.seal ?? {}, now.one.seal ?? {}), ...(sameJson(drawn.one.ids, now.one.ids) ? [] : ["an ID number"])];
  if (drawn.one === now.one || (inside.length === 0 && sameShown(drawn.one.live, now.one.live))) return { view: "seen", what: [] };
  const what = sealDifferences(both(drawn.one.read, now.one.read), both(now.one.read, drawn.one.read));
  if (what.length > 0) return { view: "moved", what };
  // From the very same answers, so it is nothing this person did.
  return drawn.stamp === now.stamp ? { view: "moved", what: inside } : { view: "own", what: [] };
}
