import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import type { AgreementAttrs } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The nodes of the layout inside an agreement block, which are in its attributes. None for any other node, or for the standard layout.
export function agreementLayoutNodes(node: TiptapNode): readonly TiptapNode[] {
  if (node.type !== OAK_AGREEMENT) return [];
  const { prints } = node.attrs as AgreementAttrs;
  if (prints.part === "fees") return prints.rows?.map(({ row }) => row) ?? [];
  if (prints.part === "services") return prints.model?.lines ?? [];
  return prints.part === "companies" ? (prints.lines ?? []) : [];
}
