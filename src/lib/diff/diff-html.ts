import { diffBlocks } from "./diff-blocks";
import type { DiffRow } from "./diff-types";
import { htmlToBlocks } from "./html-to-blocks";

// Compares two stored documents (HTML), from the older to the newer.
export function diffHtml(older: string, newer: string): DiffRow[] {
  return diffBlocks(htmlToBlocks(older), htmlToBlocks(newer));
}
