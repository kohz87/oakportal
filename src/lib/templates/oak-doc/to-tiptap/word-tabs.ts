import type { Element } from "domhandler";
import { isTag } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";

// One tab stop of Word: where, in twentieths of a point from the edge of the text, how the words stand at it, and what is drawn up to it.
export type WordTab = { at: number; kind: string; leader: string };

// The tab stops a paragraph or style has: those it takes over, with its own added and the ones it clears taken away, from left to right.
export function wordTabs(properties: Element | undefined, inherited: readonly WordTab[]): readonly WordTab[] {
  const own = childNamed(properties, "w:tabs")?.children.filter(isTag).filter((one) => one.name === "w:tab" && Number.isFinite(Number(one.attribs["w:pos"]))) ?? [];
  if (own.length === 0) return inherited;
  const stops = new Map(inherited.map((tab) => [tab.at, tab]));
  for (const { attribs } of own) {
    const at = Number(attribs["w:pos"]);
    const kind = attribs["w:val"] ?? "left";
    if (kind === "clear") stops.delete(at);
    else stops.set(at, { at, kind: ["start", "num"].includes(kind) ? "left" : kind, leader: attribs["w:leader"] ?? "none" });
  }
  return [...stops.values()].sort((a, b) => a.at - b.at);
}
