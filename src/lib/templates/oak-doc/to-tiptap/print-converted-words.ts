import { expandBlocks } from "@/lib/templates/expand-blocks";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext } from "@/lib/templates/render-types";
import { decideSections } from "@/lib/templates/sections/decide-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SAMPLE_AGREEMENT } from "@/lib/templates/agreement/sample-agreement";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionRuleValues } from "@/lib/templates/sections/section-rule-values";
import type { ConvertedOakDoc } from "./convert-oak-doc";
import { listCopies } from "@/lib/templates/repeats/list-copies";
import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import { nestedValues } from "@/lib/templates/nested-values";
import { SAMPLE_RESOLUTIONS } from "./sample-fill";
import { withoutSignatures } from "./without-signatures";

// The text the converted template prints for these values, by the same rules and renderer that print a document. A repeated section is
// printed once for each entry of its list, and a resolution with its number, as Word prints them.
export function printConvertedWords({ doc, repeats }: Pick<ConvertedOakDoc, "doc" | "repeats">, data: Record<string, unknown>, items: Readonly<Record<string, OakDocItem[]>>): string {
  const sections = listSections(doc);
  const decisions = decideSections(sections, { values: sectionRuleValues(sections, data) });
  const ctx: RenderContext = { mode: "preview", partials: new Map(), sections: new Map(), numbers: numberDocument([]), pageBreaks: new Set(), fields: new Map(), signatures: new Map(), agreement: SAMPLE_AGREEMENT };
  const rowsOf = ({ id, repeat }: SectionAttrs): RepeatRow[] =>
    (repeat === "resolutions" ? SAMPLE_RESOLUTIONS.map(({ heading, wording }) => ({ "resolution.heading": heading, "resolution.wording": wording })) : (items[repeats[id] ?? ""] ?? []).map((item) => item.values)).map((values, index) => ({ key: String(index + 1), values }));
  const html = listCopies(withoutSignatures(doc), decisions, rowsOf).map(({ section, row, blocks }) => {
    const printed = expandBlocks([...blocks], { data, aliases: row ? nestedValues(row.values) : {} }, ctx).map((block) => renderNode(block.node, block.scope, ctx)).join(" ");
    return section?.repeat === "resolutions" ? row!.key + ". " + printed : printed;
  });
  return decodeXmlText(html.join(" ").replace(/<(?:\/(?:p|h\d|li|td|th|tr)|br)[^>]*>/g, " ").replace(/<[^>]+>/g, ""));
}
