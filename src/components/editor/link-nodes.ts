import type { JSONContent } from "@tiptap/react";
import type { PartialOption } from "./PartialMenu";
import { paragraphNode } from "./paragraph-node";

// A section of the library as it is put in a text: the heading kept beside its wording, which the link alone would not print, and the link.
export function linkNodes({ name, heading }: PartialOption): JSONContent[] {
  return [...(heading ? [paragraphNode(heading)] : []), paragraphNode("{{> " + name + "}}")];
}
