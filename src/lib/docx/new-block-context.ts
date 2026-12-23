import type { BlockContext, ListRegistry } from "./types";

// A fresh context for one part of the document (the body, the header or the footer).
export function newBlockContext(widthTwips: number, registry: ListRegistry, maxImageHeightPx: number | null, follows = false, ownLine = 1, keepsSpaces = false): BlockContext {
  return {
    widthTwips,
    widthPx: Math.floor(widthTwips / 15),
    maxImageHeightPx,
    indentTwips: 0,
    style: {},
    align: null,
    registry,
    item: null,
    listIndentTwips: 0,
    keep: null,
    pageBreak: { pending: false },
    follows,
    ownLine,
    keepsSpaces,
  };
}
