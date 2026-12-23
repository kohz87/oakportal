import type { Element } from "domhandler";
import type { WordTableStyle } from "./read-word-table-styles";

// The switch of a table (w:tblLook) for each part of its style: the name newer files have, the bit of the older number, and whether the switch says no.
const SWITCHES: readonly [RegExp, string, number, boolean][] = [
  [/^firstRow$/, "w:firstRow", 0x20, false],
  [/^lastRow$/, "w:lastRow", 0x40, false],
  [/^firstCol$/, "w:firstColumn", 0x80, false],
  [/^lastCol$/, "w:lastColumn", 0x100, false],
  [/Horz$/, "w:noHBand", 0x200, true],
  [/Vert$/, "w:noVBand", 0x400, true],
];

// Whether the style of a table sets any of its rows, columns or cells apart that this table asks for. A corner counts with its row; a table that asks for nothing special gets all of them.
export function setsApart({ parts }: WordTableStyle, look: Element | undefined): boolean {
  if (!look) return parts.size > 0;
  const number = parseInt(look.attribs["w:val"] ?? "0", 16) || 0;
  const isOn = (name: string, bit: number) => (look.attribs[name] === undefined ? (number & bit) !== 0 : ["1", "true", "on"].includes(look.attribs[name]));
  return [...parts].some((part) => {
    const found = SWITCHES.find(([kind]) => kind.test(part));
    return !found || isOn(found[1], found[2]) !== found[3];
  });
}
