import type { OakDocAgreementEntity } from "@/lib/templates/oak-doc/oak-doc-agreement-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fillLayout } from "./fill-layout";

// The companies an agreement covers, each in the template's own lines, or as "1. Name (UEN: x)". Lines of a list go on in one list.
export function expandCompanyLines(lines: readonly TiptapNode[] | null, entities: readonly OakDocAgreementEntity[]): TiptapNode[] {
  if (!lines) return entities.map(({ name, uen }, index) => ({ type: "paragraph", content: [{ type: "text", text: index + 1 + ". " + name + " (UEN: " + uen + ")" }] }));
  const out: TiptapNode[] = [];
  entities.forEach(({ name, uen }, index) => {
    const { content } = fillLayout({ type: "doc", content: [...lines] }, { "agreementCompany.name": name, "agreementCompany.uen": uen });
    content!.forEach((node, at) => {
      const last = out.at(-1);
      const list = node.type === "orderedList" || node.type === "bulletList";
      if (index > 0 && at === 0 && list && last?.type === node.type) out[out.length - 1] = { ...last, content: [...(last.content ?? []), ...(node.content ?? [])] };
      else out.push(node);
    });
  });
  return out;
}
