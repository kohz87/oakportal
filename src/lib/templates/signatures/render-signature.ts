import { applyMarks } from "@/lib/templates/apply-marks";
import { blockStyle } from "@/lib/templates/block-style";
import { escapeHtml } from "@/lib/templates/escape-html";
import { fillTokens } from "@/lib/templates/fill-tokens";
import type { RenderContext, TemplateScope } from "@/lib/templates/render-types";
import type { SignatureAttrs, SignatureField } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { SignMark } from "./sign-mark";
import { signRoleText } from "./sign-role-text";
import { signatureLines } from "./signature-lines";
import { SIGNATURE_PURPOSE_LABELS } from "./signature-purpose-labels";

// A signature block: room to sign over a line, then the name, what the person signs as, and a line for the date. It is never split over two
// pages. In a document each line to fill in carries a mark (SignMark), so that its place can be read from the PDF (read-sign-anchors.ts).
// Only the source of a template has a block without a place: there the {{fields}} stay as written.
export function renderSignature(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const { role, purpose, place: stands } = node.attrs as SignatureAttrs;
  const place = ctx.signatures.get(node);
  const line = (field: SignatureField, content: string): string => {
    if (!place) return content;
    const mark: SignMark = { key: place.key + "|" + field, field, role: signRoleText(role, scope) || (purpose ? SIGNATURE_PURPOSE_LABELS[purpose] : ""), person: place.person };
    // The room beside a line that has a place of its own, and whether the line is as wide as there is space for (link-sign-marks.ts).
    const room = field === "signature" && stands ? ' data-room="' + [stands.above, stands.below, content.includes("_") ? 0 : 1].join(" ") + '"' : "";
    return '<span data-sign="' + escapeHtml(JSON.stringify(mark)) + '"' + room + ">" + content + "</span>";
  };
  const lines = signatureLines(node.attrs as SignatureAttrs, place?.person?.name ?? "", role).map(({ field, text, fill }) => {
    if (field === "signature" && stands) return "<p" + blockStyle(stands.line, ctx) + ">" + applyMarks(line(field, escapeHtml(fill)), stands.line.content![0]!.marks) + "</p>";
    if (field === "role") {
      // Somebody without a post signs with their name alone.
      const says = ctx.mode === "source" && !place ? escapeHtml(role) : fillTokens(role, scope);
      return says.trim() === "" ? "" : "<p>" + says + "</p>";
    }
    return "<p>" + escapeHtml(text) + (fill === "" ? "" : line(field, fill.replace(/\n/g, "<br>"))) + "</p>";
  });
  return "<div" + blockStyle(node, ctx) + ">" + lines.join("") + "</div>";
}
