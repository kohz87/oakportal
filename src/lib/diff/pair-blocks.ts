import type { DiffBlock } from "./diff-types";
import { splitWords } from "./split-words";
import { wordLikeness } from "./word-likeness";

// Below this two blocks are different blocks, not one that was edited.
const ALIKE = 0.5;
// The most pieces of text looked at to pair one replaced stretch (about a second's work). A longer one is shown as removed and added.
const MAX_WORK = 20_000_000;

// Which old block became which new one, in a stretch where every block differs: the in-order pairing with the most in common.
// Returns pairs of indexes, rising on both sides.
export function pairBlocks(before: readonly DiffBlock[], after: readonly DiffBlock[]): [number, number][] {
  const pieces = (block: DiffBlock) => splitWords(block.text).filter((piece) => piece.trim() !== "");
  const a = before.map(pieces);
  const b = after.map(pieces);
  const total = (list: readonly string[][]) => list.reduce((sum, item) => sum + item.length + 1, 0);
  if (a.length * total(b) + b.length * total(a) > MAX_WORK) return [];
  // A picture or a line has no words to be edited: another one is a different one.
  const edits = (block: DiffBlock) => block.look !== "picture" && block.look !== "rule";
  const width = b.length + 1;
  const likeness = new Float64Array(a.length * b.length);
  // best[i * width + j]: the most the blocks from i and from j on can have in common.
  const best = new Float64Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const alike = edits(before[i]!) && edits(after[j]!) ? wordLikeness(a[i]!, b[j]!) : 0;
      likeness[i * b.length + j] = alike;
      const paired = alike >= ALIKE ? alike + best[(i + 1) * width + j + 1]! : 0;
      best[i * width + j] = Math.max(paired, best[(i + 1) * width + j]!, best[i * width + j + 1]!);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const alike = likeness[i * b.length + j]!;
    const here = best[i * width + j]!;
    if (alike >= ALIKE && here === alike + best[(i + 1) * width + j + 1]!) pairs.push([i++, j++]);
    else if (here === best[(i + 1) * width + j]!) i++;
    else j++;
  }
  return pairs;
}
