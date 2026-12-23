import { blockStyle } from "@/lib/templates/block-style";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext, TemplateScope } from "@/lib/templates/render-types";
import type { AgreementAttrs } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { AGREEMENT_PART_LABELS } from "./agreement-part-labels";
import { expandCompanyLines } from "./expand-company-lines";
import { expandFeeTable } from "./expand-fee-table";
import { serviceSectionsHtml } from "./service-sections-html";

// A block an agreement fills: its services, fee table or companies. Without an agreement (the stored source of a template) its name stands there.
export function renderAgreement(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const { prints } = node.attrs as AgreementAttrs;
  const { agreement } = ctx;
  const style = blockStyle(node, ctx);
  if (!agreement) return "<p" + style + ">[" + AGREEMENT_PART_LABELS[prints.part] + "]</p>";
  // The agreement's own words are printed as they are: braces in a company's or a service's name are no field.
  const print = (nodes: readonly TiptapNode[]) => nodes.map((one) => renderNode(one, scope, { ...ctx, mode: "source" })).join("\n");
  const html =
    prints.part === "services"
      ? serviceSectionsHtml(agreement.services, { ...prints, startsPage: ctx.pageBreaks.has(node), print })
      : print(prints.part === "fees" ? expandFeeTable(prints.rows, agreement, prints.look) : expandCompanyLines(prints.lines, agreement.entities));
  return style === "" ? html : "<div" + style + ">" + html + "</div>";
}
