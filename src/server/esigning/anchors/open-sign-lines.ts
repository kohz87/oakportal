import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { anchorBox } from "./anchor-box";

export type PlacedBox = { type: string; anchorKey: string | null; pageNumber: number; xPercent: number; yPercent: number; widthPercent: number; heightPercent: number };

export interface OpenBlock {
  /** The key all lines of the block start with. */
  key: string;
  /** The lines no box stands on, in order. */
  lines: SignAnchor[];
  /** No line of the block has a box. */
  untouched: boolean;
}

// The signature blocks of a document that nobody signs yet, whoever they are for: those whose line to sign on (or, in a block without one, first
// line) has no box. A line has one when a box belongs to it, or a person put one of the same kind over it by hand.
export function openSignLines(anchors: readonly SignAnchor[], boxes: readonly PlacedBox[]): OpenBlock[] {
  const blocks = new Map<string, SignAnchor[]>();
  for (const anchor of anchors) {
    const key = anchor.key.slice(0, anchor.key.lastIndexOf("|"));
    blocks.set(key, [...(blocks.get(key) ?? []), anchor]);
  }
  const hasBox = (anchor: SignAnchor) => {
    const own = anchorBox(anchor);
    const meets = (start: number, size: number, from: number, length: number) => start < from + length && from < start + size;
    return boxes.some(
      (box) =>
        box.anchorKey === anchor.key ||
        (box.anchorKey === null && box.type === own.type && box.pageNumber === own.pageNumber && meets(box.xPercent, box.widthPercent, own.xPercent, own.widthPercent) && meets(box.yPercent, box.heightPercent, own.yPercent, own.heightPercent)),
    );
  };
  return [...blocks].flatMap(([key, own]) => {
    if (hasBox(own.find((anchor) => anchor.field === "signature") ?? own[0]!)) return [];
    const lines = own.filter((anchor) => !hasBox(anchor));
    return [{ key, lines, untouched: lines.length === own.length }];
  });
}
