import { expandBlocks } from "@/lib/templates/expand-blocks";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext } from "@/lib/templates/render-types";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { ConvertedOakDoc } from "./convert-oak-doc";
import { nestedValues } from "./nested-values";
import { SAMPLE_RESOLUTIONS } from "./sample-fill";

// The text the converted template prints for these values, by the same rules and renderer that print a document. A repeated section is
// printed once for each entry of its list, and a resolution with its number, as Word prints them.
export function printConvertedWords({ doc, repeats }: Pick<ConvertedOakDoc, "doc" | "repeats">, data: Record<string, unknown>, items: Readonly<Record<string, OakDocItem[]>>): string {
  const sections = listSections(doc);
  const on = new Set(decideSections(sections, { values: sectionRuleValues(sections, data) }).filter((one) => one.on).map((one) => one.id));
  const ctx: RenderContext = { mode: "preview", partials: new Map(), sections: new Map(), numbers: numberDocument([]), pageBreaks: new Set(), fields: new Map() };
  const html = (doc.content ?? []).map((node) => {
    const print = (aliases: Record<string, unknown>) => expandBlocks([node], { data, aliases }, ctx).map((block) => renderNode(block.node, block.scope, ctx)).join(" ");
    if (!isSectionNode(node)) return print({});
    if (!on.has(node.attrs.id)) return "";
    if (node.attrs.repeat === null) return print({});
    if (node.attrs.repeat === "resolutions") return SAMPLE_RESOLUTIONS.map((resolution, index) => index + 1 + ". " + print({ resolution })).join(" ");
    return (items[repeats[node.attrs.id] ?? ""] ?? []).map((item) => print(nestedValues(item.values))).join(" ");
  });
  return decodeXmlText(html.join(" ").replace(/<(?:\/(?:p|h\d|li|td|th|tr)|br)[^>]*>/g, " ").replace(/<[^>]+>/g, ""));
}
