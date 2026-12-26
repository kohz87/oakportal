import { DOMSerializer, type Node as ProseNode, type Schema } from "@tiptap/pm/model";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { OAK_AGREEMENT, OAK_FIELD, OAK_REF, OAK_SIGNATURE, type FieldAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { agreementBlockHtml } from "@/lib/templates/agreement/agreement-block-html";
import { NAMED_AGREEMENT } from "@/lib/templates/agreement/named-agreement";
import type { AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { liveSignatureLines } from "./live-signature-lines";
import { nodeFieldLook } from "./node-field-look";

// A section of a made document that is off, as the paper shows it while it is chosen: its words with their values, to read and not to change. A value it lacks stands under its name, unmarked: a section that does not
// print needs nothing. The section it names in a reference is not said here, because its number may be another one once it is on.
export function drawOffSection(schema: Schema, state: LiveState, section: SectionNode): HTMLElement {
  const box = document.createElement("section");
  box.className = "tpl-sec tpl-sec-on tpl-sec-off";
  box.contentEditable = "false";
  const { nodes, marks } = DOMSerializer.fromSchema(schema);
  const lined = (node: ProseNode) => {
    const sign = document.createElement("div");
    sign.className = "tpl-sign";
    sign.append(
      ...liveSignatureLines(state, section.attrs.id, node.attrs as SignatureAttrs).map(({ text }) => {
        const line = document.createElement("span");
        line.textContent = text;
        return line;
      }),
    );
    return sign;
  };
  const priced = (node: ProseNode) => {
    const block = document.createElement("div");
    block.className = "tpl-agr";
    // Our own HTML, as in agreement-node.ts.
    block.innerHTML = agreementBlockHtml(node.attrs.prints as AgreementPrints, state.agreement ?? NAMED_AGREEMENT);
    return block;
  };
  const named = (node: ProseNode) => {
    const attrs = node.attrs as FieldAttrs;
    const field = readLiveField(state, attrs);
    return ["span", {}, field?.value.trim() ? printFieldLook(field.value, nodeFieldLook(node.marks)) : "[" + (field?.label ?? attrs.key) + "]"] as const;
  };
  const serializer = new DOMSerializer({ ...nodes, [OAK_FIELD]: named, [OAK_REF]: () => ["span", {}, "[section]"], [OAK_SIGNATURE]: lined, [OAK_AGREEMENT]: priced }, marks);
  box.append(serializer.serializeFragment(schema.nodeFromJSON(section).content));
  return box;
}
