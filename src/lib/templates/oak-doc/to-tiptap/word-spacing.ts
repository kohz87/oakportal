import { isShaded } from "./is-shaded";
import { wordTabs, type WordTab } from "./word-tabs";
import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { isWordOn } from "./is-word-on";
import { readWordEdge, type WordEdge } from "./read-word-edge";

// How a paragraph is set, as Word writes it. Lengths are twentieths of a point; for rule "auto" a line of 240 is a single one. first is below zero for a first line that stands out.
// contextual: no space to a neighbour of the same style. over, under and between are its drawn lines (between: also one between neighbours with the same lines); beside: it has one at a side.
// align: how its lines stand (WORD_ALIGN). tabs: its tab stops. shaded: it stands on a colour. keepNext, keepLines, loose: it stays on the page of the next one, is not split over two pages, may leave one line alone.
export type WordSpacing = {
  before: number; after: number; line: number; rule: string; left: number; right: number; first: number; contextual: boolean;
  over: WordEdge | null; under: WordEdge | null; between: WordEdge | null; beside: boolean;
  align: string; tabs: readonly WordTab[]; shaded: boolean; keepNext: boolean; keepLines: boolean; loose: boolean;
};

// What Word gives a paragraph when nothing in the file says otherwise.
export const WORD_SPACING: WordSpacing = { before: 0, after: 0, line: 240, rule: "auto", left: 0, right: 0, first: 0, contextual: false, over: null, under: null, between: null, beside: false, align: "left", tabs: [], shaded: false, keepNext: false, keepLines: false, loose: false };

// The space Word puts above and under a paragraph that asks for "automatic" space.
const AUTOMATIC = 280;

// The spacing, indents and lines a paragraph's or style's own properties give, over what it has already.
export function wordSpacing(properties: Element | undefined, inherited: WordSpacing): WordSpacing {
  const own = childNamed(properties, "w:spacing")?.attribs ?? {};
  const place = childNamed(properties, "w:ind")?.attribs ?? {};
  const drawn = childNamed(properties, "w:pBdr");
  const contextual = childNamed(properties, "w:contextualSpacing");
  const read = (from: Record<string, string>, names: readonly string[]) => names.map((name) => from[name]).find((value) => value !== undefined && Number.isFinite(Number(value)));
  const negative = (value: string | undefined) => (value === undefined ? undefined : -Number(value));
  const number = (from: Record<string, string>, names: readonly string[], before: number) => Number(read(from, names) ?? before);
  const space = (name: string, before: number) => (["1", "true", "on"].includes(own[name + "Autospacing"] ?? "") ? AUTOMATIC : number(own, [name], before));
  // A file can say both. LibreOffice, which prints the Word files here, goes by the first line then, even when it is told as none.
  const first = read(place, ["w:firstLine"]) ?? negative(read(place, ["w:hanging"]));
  const on = (name: string, before: boolean) => (childNamed(properties, name) ? isWordOn(childNamed(properties, name)) : before);
  const shading = childNamed(properties, "w:shd");
  const edge = (name: string, before: WordEdge | null) => (childNamed(drawn, name) ? readWordEdge(childNamed(drawn, name)) : before);
  return {
    before: space("w:before", inherited.before),
    after: space("w:after", inherited.after),
    line: number(own, ["w:line"], inherited.line),
    rule: own["w:lineRule"] ?? inherited.rule,
    left: number(place, ["w:left", "w:start"], inherited.left),
    right: number(place, ["w:right", "w:end"], inherited.right),
    first: Number(first ?? inherited.first),
    contextual: contextual ? isWordOn(contextual) : inherited.contextual,
    over: edge("w:top", inherited.over),
    under: edge("w:bottom", inherited.under),
    between: edge("w:between", inherited.between),
    beside: ["w:left", "w:right"].some((name) => childNamed(drawn, name)) ? ["w:left", "w:right"].some((name) => readWordEdge(childNamed(drawn, name)) !== null) : inherited.beside,
    align: childNamed(properties, "w:jc")?.attribs["w:val"] ?? inherited.align,
    tabs: wordTabs(properties, inherited.tabs),
    shaded: shading ? isShaded(shading) : inherited.shaded,
    keepNext: on("w:keepNext", inherited.keepNext),
    keepLines: on("w:keepLines", inherited.keepLines),
    loose: childNamed(properties, "w:widowControl") ? !isWordOn(childNamed(properties, "w:widowControl")) : inherited.loose,
  };
}
