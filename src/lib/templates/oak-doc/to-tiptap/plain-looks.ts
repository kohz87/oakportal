import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { TEXT_COLOURS } from "@/lib/templates/letter/text-colours";
import { isShaded } from "./is-shaded";
import { isWordOn } from "./is-word-on";

const DARK = /^(?:auto|0[0-9a-f]0[0-9a-f]0[0-9a-f]|1a1a1a)$/i;
// The looks of words Oakportal does not have. They travel among the marks of a run, so one that comes from a style or the file's defaults is known as well as one of its own.
export const PLAIN_LOOKS = ["colour", "shade", "marked", "underline-kind", "letter-room", "double-strike", "raised", "effect"] as const;
export type PlainLook = (typeof PLAIN_LOOKS)[number];

// What the properties of a run or style say about each of them: true, false (as ordinary text), or undefined for nothing.
export function plainLooks(properties: Element | undefined): Record<PlainLook, boolean | undefined> {
  const value = (name: string) => childNamed(properties, name)?.attribs["w:val"];
  const on = (names: readonly string[]) => {
    const said = names.map((name) => childNamed(properties, name)).filter((one) => one !== undefined);
    return said.length === 0 ? undefined : said.some(isWordOn);
  };
  // Widened or narrowed letters, letters closer together or further apart, and text raised or lowered by points.
  const room = ([["w:spacing", "0"], ["w:w", "100"], ["w:position", "0"], ["w:fitText", "0"]] as const).filter(([name]) => childNamed(properties, name) !== undefined);
  const colour = value("w:color");
  const line = value("w:u");
  const highlight = value("w:highlight");
  const shading = childNamed(properties, "w:shd");
  const raised = value("w:vertAlign");
  return {
    colour: colour === undefined ? undefined : !DARK.test(colour) && !TEXT_COLOURS.has("#" + colour.toUpperCase()),
    shade: shading && isShaded(shading),
    marked: highlight === undefined ? undefined : highlight !== "none",
    "underline-kind": line === undefined ? undefined : !["single", "none"].includes(line),
    "letter-room": room.length === 0 ? undefined : room.some(([name, usual]) => name === "w:fitText" || (value(name) ?? usual).replace("%", "") !== usual),
    "double-strike": on(["w:dstrike"]),
    raised: raised === undefined ? undefined : raised !== "baseline",
    effect: on(["w:outline", "w:shadow", "w:emboss", "w:imprint"]),
  };
}
