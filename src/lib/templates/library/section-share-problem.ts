import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { findOpenRepeat } from "@/lib/templates/sections/find-open-repeat";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { holdsSectionNode } from "./holds-section-node";
import { libraryLink } from "./library-link";

// Why the wording of a section of a template cannot go to the library, or null when it can. The same answer on the screen and on the server.
// headingOf: see libraryLink.
export function sectionShareProblem(blocks: readonly TiptapNode[], headingOf?: (name: string) => string | null): string | null {
  const body: TiptapNode = { type: "doc", content: [...blocks] };
  if (libraryLink(body, headingOf) !== null) return "It is in the library already";
  if (blocks.every(isBlankBlock)) return "It has no text to share";
  if (holdsSectionNode(body)) return "It refers to another section or holds the agreement, which a section in the library can't do";
  return findOpenRepeat(body) === null ? null : "It has a repeat that does not end in it";
}
