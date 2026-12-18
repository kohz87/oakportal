import type { PlacedRect } from "./auto-place-layout";
import type { PlacedBox, PlacementProposal } from "./placement-types";

const SIGNATURE_WIDTH = 0.3; // fractions of the page; the same box the prompt describes
const SIGNATURE_HEIGHT = 0.06;
const DATE_WIDTH = 0.2;
const DATE_HEIGHT = 0.06;
const EPS = 1e-9;

// Keeps the proposals that can be placed: known document, signer and sent page; box wholly on the page; no overlap with a
// box already there or accepted here. Each accepted signature gets a date box beside it, else below, when the pair has none.
// Everything else is dropped, silently; the caller reports the counts.
export function acceptPlacements(input: {
  proposals: PlacementProposal[];
  documents: ReadonlyMap<string, { id: string; pages: ReadonlyMap<number, { width: number; height: number }> }>;
  signers: ReadonlyMap<string, string>;
  placed: readonly PlacedBox[];
}): PlacedBox[] {
  const accepted: PlacedBox[] = [];
  const round = (value: number) => Math.round(value * 10000) / 10000;
  const inside = (rect: PlacedRect) =>
    rect.xPercent >= -EPS &&
    rect.yPercent >= -EPS &&
    rect.xPercent + rect.widthPercent <= 1 + EPS &&
    rect.yPercent + rect.heightPercent <= 1 + EPS;
  const overlaps = (a: PlacedRect, b: PlacedRect) =>
    !(
      a.xPercent >= b.xPercent + b.widthPercent - EPS ||
      b.xPercent >= a.xPercent + a.widthPercent - EPS ||
      a.yPercent >= b.yPercent + b.heightPercent - EPS ||
      b.yPercent >= a.yPercent + a.heightPercent - EPS
    );
  const isFree = (rect: PlacedRect, documentId: string, pageNumber: number) =>
    inside(rect) &&
    [...input.placed, ...accepted].every(
      (box) => box.documentId !== documentId || box.pageNumber !== pageNumber || !overlaps(rect, box.rect),
    );
  const pairHas = (list: readonly PlacedBox[], documentId: string, recipientId: string, type: string) =>
    list.some((box) => box.documentId === documentId && box.recipientId === recipientId && box.type === type);

  for (const proposal of input.proposals) {
    const document = input.documents.get(proposal.document);
    const recipientId = input.signers.get(proposal.signer);
    const size = document?.pages.get(proposal.page);
    if (!document || !recipientId || !size) continue;
    const rect: PlacedRect = {
      xPercent: round(proposal.x / size.width),
      yPercent: round(proposal.y / size.height),
      widthPercent: SIGNATURE_WIDTH,
      heightPercent: SIGNATURE_HEIGHT,
    };
    if (!inside(rect)) continue;
    if (pairHas(input.placed, document.id, recipientId, "SIGNATURE")) continue;
    const sameSpotAgain = accepted.some(
      (box) =>
        box.documentId === document.id &&
        box.recipientId === recipientId &&
        box.type === "SIGNATURE" &&
        box.pageNumber === proposal.page,
    );
    if (sameSpotAgain) continue;
    if (!isFree(rect, document.id, proposal.page)) continue;

    accepted.push({ documentId: document.id, recipientId, type: "SIGNATURE", pageNumber: proposal.page, rect });
    const hasDate =
      pairHas(input.placed, document.id, recipientId, "DATE_SIGNED") || pairHas(accepted, document.id, recipientId, "DATE_SIGNED");
    if (hasDate) continue;
    const beside: PlacedRect = {
      xPercent: round(rect.xPercent + SIGNATURE_WIDTH + 0.02),
      yPercent: rect.yPercent,
      widthPercent: DATE_WIDTH,
      heightPercent: DATE_HEIGHT,
    };
    const below: PlacedRect = {
      xPercent: rect.xPercent,
      yPercent: round(rect.yPercent + SIGNATURE_HEIGHT + 0.004),
      widthPercent: DATE_WIDTH,
      heightPercent: DATE_HEIGHT,
    };
    const dateRect = isFree(beside, document.id, proposal.page) ? beside : isFree(below, document.id, proposal.page) ? below : null;
    if (dateRect) {
      accepted.push({ documentId: document.id, recipientId, type: "DATE_SIGNED", pageNumber: proposal.page, rect: dateRect });
    }
  }
  return accepted;
}
