import { linkedNames } from "../own-fields/linked-names";
import type { PartialMap } from "../render-types";
import type { TiptapNode } from "../tiptap-types";
import { strayLinks, type StrayLink } from "./stray-links";

// The links that can't print in the sections of the library a text takes in, however deep. within: the reference name of the section of the library each stands in, which is where it has to be put right.
export function linkedStrays(doc: TiptapNode, sections: PartialMap): (StrayLink & { within: string })[] {
  return linkedNames(doc, sections).flatMap((within) => {
    const words = sections.get(within);
    return words ? strayLinks(words).map((one) => ({ ...one, within })) : [];
  });
}
