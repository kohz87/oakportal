import type { ParentNode } from "domhandler";
import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { findControlsTagged } from "./find-controls-tagged";
import { followingText } from "./following-text";
import { unwrapSdt } from "./unwrap-sdt";
import { writeControlValue } from "./write-control-value";

// Writes a value into every field control of a copied layout block that has this tag, and unwraps the control so only the text stays.
export function fillPrototypeField(root: ParentNode, tag: string, value: string): void {
  for (const sdt of findControlsTagged(root, tag)) {
    writeControlValue(sdt, dropDoubledStop(value, followingText(sdt)));
    unwrapSdt(sdt);
  }
}
