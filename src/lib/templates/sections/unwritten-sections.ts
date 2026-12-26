import { hasWords } from "@/lib/templates/has-words";
import type { PartialMap } from "@/lib/templates/render-types";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listSections } from "./list-sections";
import type { SectionAttrs } from "./oak-node-schemas";

export type UnwrittenSection = { attrs: SectionAttrs; why: "gone" | "blank" };

// The switched-on sections of a template that would print without their words: one that follows the library where the wording is gone or blank, however deep, or one that has none itself. library: the
// wording that is there, by reference name.
export function unwrittenSections(doc: TiptapNode, library: PartialMap): UnwrittenSection[] {
  const lack = (body: TiptapNode, seen: readonly string[]): UnwrittenSection["why"] | null => {
    if (!hasWords(body)) return "blank";
    for (const key of templatePartialKeys(body)) {
      const wording = library.get(key);
      const why = seen.includes(key) ? null : wording ? lack(wording, [...seen, key]) : "gone";
      if (why) return why;
    }
    return null;
  };
  return listSections(doc).flatMap((section) => {
    const why = section.attrs.use === "off" ? null : lack({ type: "doc", content: section.content }, []);
    return why ? [{ attrs: section.attrs, why }] : [];
  });
}
