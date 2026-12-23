import type { Element } from "domhandler";
import { isWordOn } from "./is-word-on";

// A line Word draws: its kind, its width in eighths of a point, how far it is from the text in points, and its colour.
export type WordEdge = { kind: string; size: number; gap: number; colour: string };

// Reads one line of a paragraph, table or cell; null for none.
export function readWordEdge(element: Element | undefined): WordEdge | null {
  if (!element || !isWordOn(element) || (element.attribs["w:val"] ?? "nil") === "nil") return null;
  const number = (name: string, otherwise: number) => (Number.isFinite(Number(element.attribs[name] ?? otherwise)) ? Number(element.attribs[name] ?? otherwise) : otherwise);
  return { kind: element.attribs["w:val"]!, size: number("w:sz", 4), gap: number("w:space", 0), colour: (element.attribs["w:color"] ?? "auto").toLowerCase() };
}
