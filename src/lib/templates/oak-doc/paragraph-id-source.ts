import type { ParentNode } from "domhandler";
import { findDescendants } from "./find-descendants";
import { nextControlId } from "./next-control-id";

// Fresh ids for copied content: control ids above any in the part, and Word paragraph ids not yet used in it.
export function paragraphIdSource(root: ParentNode): { nextId: () => string; nextHex: () => string } {
  let controlId = nextControlId(root);
  let hex = 0x20000000;
  const taken = new Set(findDescendants(root, "w:p").map((paragraph) => paragraph.attribs["w14:paraId"]));
  return {
    nextId: () => String(controlId++),
    nextHex: () => {
      let text: string;
      do {
        hex += 1;
        text = hex.toString(16).toUpperCase().padStart(8, "0");
      } while (taken.has(text));
      return text;
    },
  };
}
