import { blockStyle } from "@/lib/templates/block-style";
import { escapeHtml } from "@/lib/templates/escape-html";
import { fillTokens } from "@/lib/templates/fill-tokens";
import type { RenderContext, TemplateScope } from "@/lib/templates/render-types";
import type { SignatureAttrs, SignatureField } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { SignMark } from "./sign-mark";
import { signRoleText } from "./sign-role-text";

const LINE = "_".repeat(30);

// A signature block: room to sign over a line, then the name, what the person signs as, and a line for the date. It is never split over two
// pages. In a document each line to fill in carries a mark (SignMark), so that its place can be read from the PDF (read-sign-anchors.ts).
// Only the source of a template has a block without a place: there the {{fields}} stay as written.
export function renderSignature(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const { role, fields } = node.attrs as SignatureAttrs;
  const place = ctx.signatures.get(node);
  const line = (field: SignatureField, content: string): string => {
    if (!place) return content;
    const mark: SignMark = { key: place.key + "|" + field, field, role: signRoleText(role, scope), person: place.person };
    return '<span data-sign="' + escapeHtml(JSON.stringify(mark)) + '">' + content + "</span>";
  };
  const name = place?.person?.name ?? "";
  const lines = [
    fields.includes("signature") ? line("signature", "<br><br>" + LINE) : null,
    fields.includes("name") ? (name === "" ? "Name: " + line("name", LINE) : escapeHtml(name)) : null,
    role.trim() === "" ? null : ctx.mode === "source" && !place ? escapeHtml(role) : fillTokens(role, scope),
    fields.includes("date") ? "Date: " + line("date", LINE) : null,
  ];
  return "<div" + blockStyle(node, ctx) + ">" + lines.flatMap((one) => (one === null ? [] : ["<p>" + one + "</p>"])).join("") + "</div>";
}
