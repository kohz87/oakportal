import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import { isUnknownPersonField } from "./is-unknown-person-field";

// The lists for which filling a Word file prints nothing for a detail it does not know (resolve-repeaters.ts, is-item-field-tag.ts). In every other one, such as the signers of an agreement, the field stays visible and is told as missing.
const BLANKED: ReadonlySet<SectionRepeat> = new Set(["directors", "shareholders", "contacts", "officers"]);

// Whether a field about one entry of a list is a detail Oakportal has not, that prints nothing in Word.
export function isBlankedPersonField(kind: SectionRepeat, key: string): boolean {
  return BLANKED.has(kind) && isUnknownPersonField(kind, key);
}
