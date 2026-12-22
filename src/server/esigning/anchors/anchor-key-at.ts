import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { anchorBox, type AnchorBox } from "./anchor-box";

const SAME_PLACE = 0.0001;

// The line of a signature block a box stands on, or null for a box a person put somewhere else. A box that is moved, or made another kind,
// stops belonging to the block, so it is never moved again when the document changes.
export function anchorKeyAt(anchors: readonly SignAnchor[], box: Omit<AnchorBox, "type" | "label"> & { type: string }): string | null {
  const found = anchors.find((anchor) => {
    const own = anchorBox(anchor);
    return (
      own.type === box.type &&
      own.pageNumber === box.pageNumber &&
      (["xPercent", "yPercent", "widthPercent", "heightPercent"] as const).every((side) => Math.abs(own[side] - box[side]) <= SAME_PLACE)
    );
  });
  return found?.key ?? null;
}
