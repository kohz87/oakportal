import type { BlockContext } from "./types";

// How one of several blocks in a row is kept with the rest: in a group, all but the last stay with the block after them.
export function keepFor(keep: BlockContext["keep"], last: boolean): BlockContext["keep"] {
  return keep === "group" && !last ? "all" : keep;
}
